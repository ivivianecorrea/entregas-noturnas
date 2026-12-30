import * as THREE from 'three';
import {
  abandonOrderContract,
  cancelUndeliveredOrdersOnSleep,
  canStartHealPotion,
  countShelfPotions,
  createEmptyIngredients,
  createEmptyPackedBoxes,
  createEmptyPotions,
  createEmptySeeds,
  createEmptyShelfSlots,
  createOrdersForDay,
  createOrdersPreservingActiveContracts,
  derivePackedBoxesFromParcels,
  ensureOrderBoardSlotsFilled,
  evaluateCauldronMix,
  findFirstEmptyShelfSlot,
  generateRandomDeliveryOrder,
  getOrderBoardVisibleSlots,
  getOrderBoxScaleFactor,
  getOrderHouseShortLabel,
  getOrderRequiredCount,
  getPackedBoxLabel,
  HEAL_ANIM_DURATION,
  INGREDIENT_NAMES,
  MAX_CAULDRON_INGREDIENTS,
  packOrderIntoCarriedParcels,
  placePolaroidFilmInShelfSlot,
  placePotionInShelfSlot,
  PLANT_IDS,
  POTION_NAMES,
  replenishDeliveredOrderSlot,
  selectOrderContracts,
  stepHealingPotionAnim,
  swapCarriedParcelSlots,
  takePolaroidFilmFromShelfSlot,
  takePotionFromShelfSlot,
} from './alchemy';
import {
  createInitialTutorialProgress,
  evaluateDailyTutorialState,
  getDeliveredTodayCount,
  getTutorialOrderRestriction,
  grantTutorialDayReward,
  sanitizeTutorialProgress,
  TUTORIAL_MAX_DAYS,
  type TutorialProgressState,
} from './tutorialSystem';
import { detectFootstepSurface, GameAudio } from './audio';
import {
  BESTIARY_CATEGORIES,
  BESTIARY_ENTRY_BY_ID,
  BESTIARY_TOTAL_ENTRIES,
  BESTIARY_TOTAL_SPREADS,
  buildFallbackBestiaryPortraitDataUrl,
  buildPhotoGalleryPinEntries,
  clampBestiarySpread,
  clampCameraZoom,
  consumePolaroidShot,
  ensureBestiaryPixelFontLoaded,
  evaluateCameraShotTargets,
  findPhotoGalleryPinIndexAtPoint,
  formatDefaultPolaroidDateStamp,
  getBestiaryEntryForSpread,
  getCameraFovForZoom,
  getCameraZoomBounds,
  isBestiaryPixelFontReady,
  isValidBestiaryEntryId,
  loadBestiaryPhotosCache,
  loadPolaroidMemosCache,
  loadScenicPolaroidsCache,
  MAX_POLAROID_FILM_CARTRIDGES,
  MAX_SCENIC_POLAROID_PHOTOS,
  POLAROID_FILM_CAPACITY,
  registerBestiaryPhotoSubjects,
  reloadPolaroidFilmPack,
  resolvePolaroidKeyXAction,
  sanitizePolaroidDateStampText,
  sanitizePolaroidMemosMap,
  sanitizePolaroidMemoText,
  saveBestiaryPhotosCache,
  savePolaroidMemosCache,
  saveScenicPolaroidsCache,
  selectBestiaryCaptureTargets,
  stepCameraZoom,
  type BestiaryEntryId,
  type CameraSubjectCandidate,
  type PolaroidMemoMeta,
  type ScenicPolaroidPhoto,
} from './bestiary';
import {
  syncTownRecipientsForDay,
  syncTownVillagerOrders,
  updateTownVillagerRoutines,
} from './townBuilder';
import {
  scareFaunaOnSneeze,
  stepFaunaStealthDetection,
  stepForestFaunaSounds,
  triggerFrogVocalSacSync,
  updateForestFaunaAnimations,
} from './faunaBuilder';
import { computeDayButterflyVisibility } from './floraSystem';
import {
  CAMPFIRE_COUNT,
  CAMPFIRE_INTERACT_IMMUNITY_DURATION,
  pickCampfireIndicesForNight,
  stepCampfireProximityWarmth,
} from './campfires';
import {
  advanceGardenBedNight,
  createInitialGardenBeds,
  getNextGardenBedUpgradeCost,
  getUnlockedGardenBedCount,
  harvestGardenBed,
  interactWateringCanSpot,
  isGardenBedUnlocked,
  MAX_GARDEN_BEDS,
  plantSeedInBed,
  purchaseGardenBedUnlock,
  regenerateEmptySignatureGardenBeds,
  waterGardenBed,
} from './garden';
import {
  areHostileMonstersUnlocked,
  CABIN_SAFE_ZONE_RADIUS,
  clampOffRoadMonsterSpawn,
  computeForwardMonsterSpawn,
  computeNightEscalation,
  computeSignLanternRevealTarget,
  generateOffRoadEncounterPlan,
  generateRouteEncounterPlan,
  getEncounterZoneMode,
  getLanternLightProfile,
  getMonsterSpeedMultiplier,
  getNearestTownSector,
  getReactionTimeMultiplier,
  isHostileArchetype,
  isInCrossroadsFog,
  isPointInCabinSafeZone,
  nextLanternMode,
  ROUTE_EXCLUSIVE_MONSTER,
  stepMonsterAI,
  stepSignRevealProgress,
  type OffRoadEncounterSlot,
  type RouteEncounterPlan,
  type RouteEncounterSlot,
} from './nightMonsters';
import { isPointInThreeKeysMist } from './worldLoreLandmarks';
import {
  advanceDragonflyHydrationNight,
  canDragonflySprint,
  computeDragonflyGroundRunBlend,
  computeDragonflyLegPose,
  computeDragonflyParkedGroundY,
  computeDragonflyWingPose,
  createInitialDragonflyCareState,
  doesHeldBucketHaveWater,
  getDragonflyInteractionPrompt,
  hydrateDragonflyWithBucket,
  isHoldingWellBucket,
  lowerWellBucket,
  MAX_WATERING_CAN_WATER,
  raiseWellBucket,
  refillWateringCanAtWell,
  resetWellBucketForNewDay,
  returnBucketToWell,
  sanitizeDragonflyCareState,
  takeFilledWellBucket,
  type DragonflyCareState,
} from './dragonflyCare';
import {
  advanceCabinFireNight,
  canCauldronHeat,
  collectForestStick,
  createInitialCabinFireState,
  depositSticksToShed,
  feedCabinHearth,
  HEARTH_REST_DUSK_FUEL_COST,
  isCabinHearthLit,
  MAX_CARRIED_STICKS,
  MAX_HEARTH_FUEL,
  MAX_WOOD_SHED_STICKS,
  sanitizeCabinFireState,
  stepCabinHearthFuel,
  withdrawStickFromShed,
  type CabinFireState,
} from './cabinFireCold';
import { sampleLakeStateAt, waterSurfaceHeightAt } from './lakes';
import {
  CABIN_CENTER,
  CAMERA_NEAR_PLANE,
  canSafelyDismount,
  computeMountedDragonflyPose,
  computeTitleOrbitCameraPose,
  createCabinDoorCollider,
  createStaticColliders,
  CROUCH_WALK_SPEED_MULT,
  floorHeightAt,
  GRAVITY,
  groundHeightAt,
  JUMP_VELOCITY,
  PIER_CENTER,
  PLAYER_CROUCH_EYE_HEIGHT,
  PLAYER_EYE_HEIGHT,
  PLAYER_MOUNT_EYE_HEIGHT,
  PLAYER_RADIUS,
  resolveHorizontalCollision,
  sanitizeMountedTakeoffState,
  stepPlayerMovement,
  syncCabinDoorCollider,
  WALK_SPEED,
  type PlayerBodyState,
} from './physics';
import {
  buildProtagonistModel,
  PROTAGONIST_EYE_HEIGHT,
  type ProtagonistHeldItemState,
  type ProtagonistModel,
} from './protagonistBuilder';
import {
  CoopSessionManager,
  createEmptyCoopStatus,
  lerpRemotePlayerState,
  type CoopActionEventPacket,
  type CoopChatPacket,
  type CoopEconomySyncPacket,
  type CoopGiveItemPacket,
  type CoopPingPacket,
  type CoopPlayerStatePacket,
  type CoopWeatherKind,
  type CoopWorldSyncPacket,
} from './coopP2P';
import {
  computeCoopRadioLink,
  CoopRadioVoiceEngine,
  type CoopRadioSignalState,
} from './coopRadio';
import {
  canPlayerUseMount,
  computeGiantFrogAnimPose,
  COOP_BUNK_COLLIDERS,
  GIANT_FROG_FIRST_PERSON_EYE_HEIGHT,
  GIANT_FROG_GROUND_REST_HEIGHT,
  GIANT_FROG_MOUNT_Y_OFFSET,
  GIANT_FROG_RIDER_SEAT_Y_OFFSET,
  GIANT_FROG_THIRD_PERSON_EXTRA_DIST,
  GIANT_FROG_THIRD_PERSON_EXTRA_HEIGHT,
  isCoopWorldModeActive,
  stepBunkLadderClimb,
  stepGiantFrogMovement,
  type CoopMountKind,
} from './coopPropsBuilder';
import {
  createDefaultPlayerAppearance,
  isValidBodyColorId,
  isValidHatColorId,
  loadStoredPlayerAppearance,
  saveStoredPlayerAppearance,
  type BodyColorId,
  type HatColorId,
  type PlayerAppearance,
} from './playerAppearance';
import {
  type CameraPerspectiveMode,
  computeThirdPersonCameraPose,
  stepThirdPersonZoom,
  THIRD_PERSON_DEFAULT_DIST,
  type ThirdPersonCameraPoseResult,
  toggleCameraPerspectiveMode,
} from './cameraPerspective';
import {
  DEFAULT_KEYBINDS,
  loadKeybinds,
  matchesKeybind,
  type KeybindAction,
  type KeybindMap,
} from './keybinds';
import {
  CABIN_MIRROR_LOCAL,
  createMirrorReflectionWorkspace,
  MIRROR_INSPECT_FOV,
  updateMirrorReflectionCamera,
} from './cabinMirror';
import {
  getPlayerRouteProgress,
  isPointInMirrorPuddle,
  nearestRoadPoint,
  resolveCrossroadsSignSideForViewer,
  sampleRoutePoint,
  SHORTCUT_TRAIL_POINTS,
} from './routes';
import {
  computeMirrorRtSize,
  computePs1InternalSize,
  cycleGraphicsQuality,
  detectRecommendedGraphicsQuality,
  GRAPHICS_QUALITY_KEY,
  GRAPHICS_QUALITY_PRESETS,
  hasStoredGraphicsQuality,
  isValidGraphicsQuality,
  loadStoredGraphicsQuality,
  saveStoredGraphicsQuality,
} from './ps1Config';
import {
  createPs1MaterialSet,
  createPs1PostPass,
  createPs1Uniforms,
  PS1_WORLD_LIGHT_COUNT,
} from './ps1Materials';
import {
  clampRecipeBookSpread,
  RECIPE_BOOK_TOTAL_SPREADS,
  resolveTwoStepBookToggle,
} from './recipeBook';
import { DIFFICULTY_PROFILES, isValidDifficultyId } from './difficulty';
import {
  advanceGameHour,
  computeAtmosphere,
  computeBedTransition,
  computeCabinLightDayNightBalance,
  computeCabinLightingProfile,
  computeCelestialSkyPositions,
  formatClock,
  GAME_HOURS_PER_SECOND,
  isDragonflyFlightWindow,
  isNightPeriod,
  START_HOUR,
} from './timeCycle';
import {
  computeDeliveryReward,
  createInitialConsumables,
  createInitialUpgrades,
  getCauldronExtraBottleChance,
  getDragonflyCargoLevel,
  getDragonflyFlightModifiers,
  getLanternDrainMultiplier,
  getMaxActiveParcels,
  getMaxHealthForUpgrade,
  getMaxIngredientStockForUpgrade,
  getMaxLanternOilForUpgrade,
  getMaxOilFlasksForUpgrade,
  getMaxPotionsForUpgrade,
  getOfferCost,
  getRecipientDialogue,
  hasFragileProtection,
  MAX_CABIN_OIL_CHARGES,
  MAX_OIL_FLASKS,
  purchaseShopOffer,
  SHOP_CATALOG,
  TOWN_METADATA,
} from './townCatalog';
import {
  DESK_PICKUP_ANIM_DURATION,
  evaluateDeskPickupCameraSway,
  isDirectInteractableHitValid,
  resolveDeskAndCurtainRaycastPriority,
  type CabinRaycastCandidateHit,
} from './cabinDecorBuilder';
import {
  getDeliverySpotById,
  isPointInsideDeliveryHouseInterior,
  isPointInsideShopInterior,
  TOWN_CENTER_BY_ID,
  TOWN_HALF_EXTENT,
} from './townLayout';
import {
  canDirectTapCabinProp,
  canLeftClickStorePolaroidFilmOnShelf,
  canTriggerWithLeftClick,
  detectInitialControlMode,
  hasAnyHandOrUiToUnequip,
  hasStoredBottomHudHints,
  INPUT_MODE_ORDER,
  loadStoredBottomHudHints,
  nextInputModePreference,
  resolveActiveControlMode,
  saveStoredBottomHudHints,
} from './inputMode';
import type {
  AabbCollider,
  ActiveControlMode,
  ActiveDialogue,
  ActiveOverlayScreen,
  ActiveStationModal,
  AudioVolumeSettings,
  BestiarySpreadScreenBounds,
  CarriedParcel,
  DeliveryOrder,
  DifficultyId,
  GameMode,
  GameOutcome,
  GameSettings,
  GardenBedStatus,
  GraphicsQualityMode,
  HudSnapshot,
  IngredientId,
  InputModePreference,
  InteractableInfo,
  LanternMode,
  LeftHandItem,
  OrderHistoryEntry,
  OrderStampEvent,
  OrderStampOutcome,
  PackedBoxInventory,
  PlantIngredientId,
  PlantSeedInventory,
  PolaroidGalleryItem,
  PotionId,
  RecipeId,
  SeasonId,
  ShelfSlotItem,
  ShopId,
  CoopStatusSnapshot,
  TownCrystalScreenBounds,
  TownId,
  TownReputationMap,
} from './types';
import {
  evaluateSeasonState,
  evaluateSeasonalFaunaBehavior,
  getSeasonForDay,
  getSeasonLabel,
} from './seasons';
import {
  adjustTownReputation,
  createInitialTownReputation,
  createOrderHistoryEntry,
  isUrgentOrderExpired,
  ORDER_HISTORY_MAX_ENTRIES,
  REP_DELIVERY_SUCCESS,
  REP_FAILED_ORDER,
  REP_SHOP_PURCHASE,
  REP_WRONG_DELIVERY,
  sanitizeOrderHistory,
  sanitizeTownReputation,
} from './townReputation';
import type { AudioCategory } from './audio';
import {
  computeBackpackSlotLayout,
  createBackpack3DRig,
  getBackpackBaseSampleOffsets,
  resolveBackpackSurfaceY,
  type BackpackItemEntry,
} from './backpack3d';
import {
  createViewmodelRig,
  evaluateStudyPickupCameraSway,
} from './viewmodel';
import {
  COLD_DURATION_NIGHTS,
  getColdWakeupToast,
  getEffectiveColdMaxHealth,
  getEffectiveColdMaxStamina,
  COLD_STAMINA_REGEN_MULT,
  COLD_WAKEUP_TOAST,
  COLD_WALK_SPEED_MULT,
  computeLightningFlashEnvelope,
  computeRainExposureModifiers,
  createInitialColdExposureState,
  createInitialWeatherState,
  interactCoatRackGarment,
  loadPersistedColdState,
  loadPersistedMushroomCoatState,
  loadPersistedRaincoatState,
  prepareWeatherForBedToNight,
  resetWeatherForNewDay,
  resolveDayTransitionCold,
  rollNextSneezeDelay,
  savePersistedColdState,
  savePersistedMushroomCoatState,
  savePersistedRaincoatState,
  stepRainColdExposure,
  stepWeatherDirector,
  writeLightningBoltSegments,
  type ColdExposureState,
  type WeatherState,
} from './weather';
import {
  DEFAULT_AUDIO_VOLUME_SETTINGS,
  sanitizeSerializableProgress,
  type SerializableGameProgress,
} from './saveData';
import {
  BADGE_BY_ID,
  createInitialAchievementState,
  evaluateAchievementUnlocks,
  sanitizeAchievementState,
  type AchievementAccountState,
  type AchievementStats,
} from './achievements';
import {
  getBadgeCopy,
  getBestiaryCategoryCopy,
  getFaunaCopy,
  getHouseLabel,
  getIngredientName,
  getLocalizedInteractablePrompt,
  getMonsterDisplayName,
  getPotionName,
  getRecipientName,
  getShopCopy,
  getTownName,
  getTownShortBoxName,
  hasStoredLanguage,
  isValidGameLanguage,
  loadStoredLanguage,
  saveStoredLanguage,
  type GameLanguage,
} from './i18n';
import { getOrderBoardEmptyPrompt, getOrderBoardSlipPrompt } from './orderBoardLogic';
import {
  createInactiveWakeCutsceneHud,
  createInitialWakeCutsceneState,
  evaluateWakeCutscenePose,
  getWakeStandPos,
  stepWakeCutscene,
  WAKE_STAND_POS,
  type WakeBunkSlot,
  type WakeCutsceneHudState,
  type WakeCutsceneState,
} from './wakeCutscene';
import { animateNightMonsterVisual, animateRoadGiantVisual } from './monsterBuilder';
import {
  canTriggerRoadGiantEncounter,
  createRoadGiantState,
  startRoadGiantCrossing,
  stepRoadGiantEncounter,
  type RoadGiantState,
  type RoadGiantStepOutput,
} from './roadGiantEncounter';
import {
  advanceBlackCutsceneInput,
  buildBlackCutsceneHudView,
  canTriggerBreathRevelation,
  computeSkyTitleFraming,
  computeSkyTitleWorldDimensions,
  createInitialAmanitaStagingState,
  createInitialBlackCutsceneState,
  buildCutsceneTextSoundCue,
  canTriggerForestNightDay7,
  createInitialHardNightTracker,
  createInitialSkyTitleState,
  fitSkyTitleCanvasLines,
  getSkyTitleText,
  hasSeenNarrativeCutscene,
  isPointAtThreeKeysAltar,
  isPointInAmanitaWorkshop,
  isPointInMirrorMeetingHall,
  isSpeakableCutsceneToken,
  markNarrativeCutsceneSeen,
  NARRATIVE_CUTSCENE_SCRIPTS,
  normalizeAngleRad,
  sanitizeNarrativeCutsceneFlags,
  SKY_TITLE_CANVAS_HEIGHT,
  SKY_TITLE_CANVAS_WIDTH,
  SKY_TITLE_DISTANCE,
  SKY_TITLE_HEIGHT_Y,
  startAmanitaStaging,
  startBlackCutscene,
  startSkyTitleCutscene,
  stepAmanitaStaging,
  stepBlackCutscene,
  stepSkyTitleCutscene,
  type AmanitaStagingState,
  type BlackCutsceneState,
  type HardNightTracker,
  type NarrativeCutsceneFlags,
  type NarrativeCutsceneId,
  type SkyTitleState,
} from './narrativeCutscenes';
import { buildWorld } from './worldBuilder';

const BEST_SCORE_KEY = 'vespera_best_score_v1';
const DIFFICULTY_KEY = 'vespera_difficulty_v1';
const INPUT_MODE_KEY = 'vespera_input_mode_v1';
const AUDIO_SETTINGS_KEY = 'vespera_audio_settings_v1';
const WATERING_ANIM_DURATION = 0.95;
const COAT_EQUIP_ANIM_DURATION = 0.34;
const SNEEZE_ANIM_DURATION = 0.58;
const BACKPACK_OPEN_DURATION = 0.40;
const BACKPACK_CLOSE_DURATION = 0.36;
const STUDY_PICKUP_ANIM_DURATION = 1.6;
const POLAROID_RAISE_DURATION = 0.28;
const POLAROID_LOWER_DURATION = 0.24;
const POLAROID_DEVELOP_ANIM_DURATION = 2.4;
const POLAROID_RELOAD_ANIM_DURATION = 0.68;
const BESTIARY_COVER_OPEN_DURATION = 0.34;
const BESTIARY_COVER_CLOSE_DURATION = 0.28;
const BESTIARY_PAGE_FLIP_DURATION = 0.24;
const WARM_ELIXIR_DURATION = 120;
const EMPTY_FAUNA_MARKERS: HudSnapshot['faunaMarkers'] = [];
type CauldronEvalResult = ReturnType<typeof evaluateCauldronMix>;

export function computeRaincoatReminderMessage(input: {
  rainIntensity: number;
  inCabin: boolean;
  wearingRaincoat: boolean;
  hasRaincoat: boolean;
  isTouchControl: boolean;
  cooldownRemaining: number;
  season?: SeasonId;
  lang?: GameLanguage;
}): { message: string | null; resetCooldown: boolean } {
  const en = input.lang === 'en';
  if (
    input.season === 'winter' ||
    input.inCabin ||
    input.rainIntensity < 0.25 ||
    input.wearingRaincoat
  ) {
    return {
      message: null,
      resetCooldown:
        input.season === 'winter' ||
        input.inCabin ||
        input.rainIntensity < 0.15 ||
        input.wearingRaincoat,
    };
  }
  if (input.cooldownRemaining > 0) {
    return { message: null, resetCooldown: false };
  }
  if (input.hasRaincoat) {
    return {
      message: en
        ? 'It is raining! The cold rain drains your stamina without protection.'
        : 'Está chovendo! A chuva fria reduz sua energia sem proteção.',
      resetCooldown: false,
    };
  }
  return {
    message: en
      ? 'It is raining! Grab the yellow raincoat from the cabin coat rack to avoid catching a cold.'
      : 'Está chovendo! Pegue a capa de chuva amarela no cabideiro da cabana para evitar resfriado.',
    resetCooldown: false,
  };
}

function detectSoftwareGl(): boolean {
  const probe = document.createElement('canvas');
  const gl = probe.getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

export class VesperaEngine {
  private container: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private renderer: THREE.WebGLRenderer;
  private ps1RenderTarget: THREE.WebGLRenderTarget;
  private mirrorRT: THREE.WebGLRenderTarget;
  private ps1PostPass = createPs1PostPass();
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private audio = new GameAudio();

  private ps1Uniforms = createPs1Uniforms();
  private materials = createPs1MaterialSet(this.ps1Uniforms);
  private world = buildWorld(this.materials);
  private protagonist = buildProtagonistModel(this.materials);
  private mirrorWorkspace = createMirrorReflectionWorkspace();
  private backpackRig = createBackpack3DRig(this.ps1Uniforms);
  private viewmodel = createViewmodelRig();

  private fog: THREE.Fog;
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private playerLanternLight: THREE.PointLight;

  // Pooled chimney smoke particle buffer (fireflies are rendered via world.firefliesPoints)
  private particleCount = 30;
  private particlePositions = new Float32Array(30 * 3);
  private particleVelocities = new Float32Array(30 * 3);
  private particleAges = new Float32Array(30);
  private particlePoints: THREE.Points;
  private particleGeo: THREE.BufferGeometry;
  private particleMat: THREE.PointsMaterial;

  // Dynamic night-flight weather: pooled rain streaks & 3D jagged lightning bolt
  private weatherState: WeatherState = createInitialWeatherState();
  private readonly rainCount = 420;
  private rainDropWorldPos = new Float32Array(420 * 3);
  private rainDropSpeedScale = new Float32Array(420);
  private rainLinePositions = new Float32Array(420 * 2 * 3);
  private rainGeo: THREE.BufferGeometry;
  private rainMat: THREE.LineBasicMaterial;
  private rainLines: THREE.LineSegments;
  private readonly snowCount = 340;
  private snowWorldPos = new Float32Array(340 * 3);
  private snowSpeedScale = new Float32Array(340);
  private snowFlakePositions = new Float32Array(340 * 3);
  private snowGeo: THREE.BufferGeometry;
  private snowMat: THREE.PointsMaterial;
  private snowTex: THREE.CanvasTexture;
  private snowPoints: THREE.Points;
  private readonly maxBoltSegments = 48;
  private boltPositions = new Float32Array(48 * 2 * 3);
  private boltGeo: THREE.BufferGeometry;
  private boltMat: THREE.LineBasicMaterial;
  private boltLines: THREE.LineSegments;
  private lightningTimer = 0;
  private lightningDuration = 0.45;
  private lightningPeak = 0;
  private lightningKind: 'distant' | 'near' = 'distant';
  private activeLightningFlash = 0;
  private readonly lightningDir = new THREE.Vector3(0.4, 0.65, -0.6);
  private readonly _flashColor = new THREE.Color();
  private readonly _targetFogColor = new THREE.Color(0x735b46);
  private readonly _targetSkyColor = new THREE.Color(0x695443);
  private readonly _baseFogColor = new THREE.Color(0x735b46);
  private readonly _baseSkyColor = new THREE.Color(0x695443);
  private _baseFogNear = 15;
  private _baseFogFar = 62;
  private _fogInitialized = false;
  private pendingThunder: Array<{
    delay: number;
    kind: 'distant' | 'near';
    pan: number;
    x: number;
    y: number;
    z: number;
  }> = [];

  private encounterPlan: RouteEncounterPlan = generateRouteEncounterPlan(1);
  private offRoadEncounterPlan: OffRoadEncounterSlot[] = generateOffRoadEncounterPlan(1);
  private offRoadTravelDist = 0;
  private readonly _monsterTrackPos = { x: 0, z: 0 };
  private hasMonsterTrackPos = false;
  private activeEncounter: {
    slot: RouteEncounterSlot;
    monsterIdx: number;
    timeActive: number;
  } | null = null;
  private isBeingDragged = false;
  private dragIntensity = 0;
  private activeDragStruggle = 0;
  private activeDragMonsterName: string | null = null;
  private droppedBoxTownId: TownId | null = null;
  private droppedParcel: CarriedParcel | null = null;
  private thiefStolenTownId: TownId | null = null;
  private stolenParcel: CarriedParcel | null = null;
  private traversalLeg: 'cabin' | 'outbound' | 'town' | 'inbound' = 'cabin';
  private jumpscareTimer = 0;
  private readonly jumpscareDuration = 2.65;
  private jumpscareSeq = 0;
  private jumpscarePendingDeath = false;
  private wakeCutsceneToastOverride: string | null = null;
  private roadGiantState: RoadGiantState = createRoadGiantState();
  private readonly roadGiantLookVec = new THREE.Vector3();
  private roadGiantLastHudWarning = false;
  private roadGiantLastHudBlackout = false;

  private narrativeCutscenesSeen: NarrativeCutsceneFlags = {};
  private monsterPhotosTaken = 0;
  private blackCutscene: BlackCutsceneState = createInitialBlackCutsceneState();
  private skyTitleState: SkyTitleState = createInitialSkyTitleState();
  private amanitaStaging: AmanitaStagingState = createInitialAmanitaStagingState();
  private hardNightTracker: HardNightTracker = createInitialHardNightTracker();
  private pendingBestiary10Cutscene = false;
  private bestiary10DelayTimer = 0;
  private readonly skyTitleCanvas: HTMLCanvasElement;
  private readonly skyTitleTex: THREE.CanvasTexture;
  private readonly skyTitleGeo: THREE.PlaneGeometry;
  private readonly skyTitleMat: THREE.MeshBasicMaterial;
  private readonly skyTitleMesh: THREE.Mesh;

  private cabinDoorCollider = createCabinDoorCollider();
  private campfireColliders: AabbCollider[] = Array.from({ length: CAMPFIRE_COUNT }, () => ({
    minX: 0,
    maxX: 0,
    minZ: 0,
    maxZ: 0,
    maxY: 1.5,
  }));
  private colliders = [
    ...createStaticColliders(),
    ...this.world.treeColliders,
    ...this.campfireColliders,
    this.cabinDoorCollider,
  ];
  private mode: GameMode = 'title';
  private outcome: GameOutcome = 'none';
  private wakeCutscene: WakeCutsceneState = createInitialWakeCutsceneState();
  private wakeCutsceneHud: WakeCutsceneHudState = createInactiveWakeCutsceneHud();
  private activeStation: ActiveStationModal = 'none';
  private activeBedId: string | null = null;
  private activeOrderBoardOrderId: string | null = null;
  private activeOrderBoardSlotIndex: number | null = null;
  private highlightedOrderBoardSlot: number | null = null;
  private activeOrderBoardTarget: { slotIndex: number; orderId: string | null } | null = null;
  private orderBoardFocusPhase: 'idle' | 'zooming_in' | 'reading' | 'zooming_out' = 'idle';
  private orderBoardZoomProgress = 0;
  private readonly orderBoardBaseCamPos = new THREE.Vector3();
  private readonly orderBoardBaseCamQuat = new THREE.Quaternion();
  private readonly orderBoardTargetCamPos = new THREE.Vector3();
  private readonly orderBoardTargetCamQuat = new THREE.Quaternion();
  private readonly _slipWorldPos = new THREE.Vector3();
  private readonly _slipWorldQuat = new THREE.Quaternion();
  private readonly _slipNormal = new THREE.Vector3();
  private readonly _slipLookMat = new THREE.Matrix4();
  private readonly _camUp = new THREE.Vector3(0, 1, 0);
  private townReputation: TownReputationMap = createInitialTownReputation();
  private orderHistory: OrderHistoryEntry[] = [];
  private activeOrderStampEvent: OrderStampEvent | null = null;
  private pendingPostWakeStampEvent: OrderStampEvent | null = null;
  private orderStampQueue: OrderStampEvent[] = [];
  private processedOrderStampIds = new Set<number>();
  private orderStampSeq = 0;
  private wrongDeliveryCooldowns = new Map<string, number>();
  private crystalFocusPhase: 'idle' | 'rising' | 'inspecting' | 'lowering' = 'idle';
  private crystalFocusProgress = 0;
  private crystalScreenBounds: TownCrystalScreenBounds[] = [];
  private readonly crystalBaseCamPos = new THREE.Vector3();
  private readonly crystalBaseCamQuat = new THREE.Quaternion();
  private readonly crystalTargetCamPos = new THREE.Vector3();
  private readonly crystalTargetCamQuat = new THREE.Quaternion();
  private readonly _crystalLookTarget = new THREE.Vector3();
  private readonly _crystalLookMat = new THREE.Matrix4();
  private mirrorFocusPhase: 'idle' | 'zooming_in' | 'inspecting' | 'zooming_out' = 'idle';
  private mirrorFocusProgress = 0;
  private mirrorSpinOffset = 0;
  private mirrorCrouchPreview = false;
  private mirrorCrouchProgress = 0;
  private mirrorWalkDistance = 0;
  private mirrorWalkSpeed = 0;
  private mirrorJumpY = 0;
  private mirrorJumpVy = 0;
  private mirrorJumpGrounded = true;
  private protagonistJumpPrepTimer = 0;
  private protagonistLandingImpact = 0;
  private protagonistJumpParity: 1 | -1 = 1;
  private prevProtagonistGrounded = true;
  private prevProtagonistAirVy = 0;
  private prevProtagonistYaw = 0;
  private prevMainProtagonistYaw = 0;
  private cabinFloorCamLift = 0;
  private cameraMode: CameraPerspectiveMode = 'first_person';
  private thirdPersonTargetDist = THIRD_PERSON_DEFAULT_DIST;
  private coopStatus: CoopStatusSnapshot = createEmptyCoopStatus();
  private coopManager: CoopSessionManager | null = null;
  private remoteProtagonist: ProtagonistModel | null = null;
  private remoteTargetState: CoopPlayerStatePacket | null = null;
  private remoteCurrentState: CoopPlayerStatePacket | null = null;
  private remoteHeldItemState: ProtagonistHeldItemState = { kind: 'none' };
  private playerAppearance: PlayerAppearance = loadStoredPlayerAppearance();
  private remoteAppearance: PlayerAppearance = createDefaultPlayerAppearance();
  private applyingRemoteEconomySync = false;
  private coopRadioOwned = false;
  private coopRadioMuted = false;
  private coopRadioSignalState: CoopRadioSignalState = 'strong';
  private coopRadioSignal = 1;
  private coopRadioStream: MediaStream | null = null;
  private readonly coopRadioVoice = new CoopRadioVoiceEngine();
  private coopChatOpen = false;
  private coopChatSeq = 0;
  private coopChatBubbles: Array<{
    id: number;
    sender: 'self' | 'peer';
    text: string;
    timer: number;
    maxTimer: number;
  }> = [];
  private coopChatHistory: Array<{
    id: number;
    sender: 'self' | 'peer';
    text: string;
    timer: number;
  }> = [];
  private coopPingActiveTimer = 0;
  private coopHudRefreshTimer = 0;
  private readonly _coopProjVec = new THREE.Vector3();
  private thirdPersonCurrentDist = THIRD_PERSON_DEFAULT_DIST;
  private thirdPersonClippedDist = THIRD_PERSON_DEFAULT_DIST;
  private readonly thirdPersonCamOut: ThirdPersonCameraPoseResult = {
    x: 0,
    y: 0,
    z: 0,
    effectiveDist: THIRD_PERSON_DEFAULT_DIST,
    clipped: false,
  };
  private readonly protagonistHeldItemState: ProtagonistHeldItemState = {
    kind: 'none',
    potionId: null,
    ingredientId: null,
    waterBucketHasWater: false,
    wateringCanWater: 0,
    wateringPourProgress: 0,
    bucketPourProgress: 0,
  };
  private readonly _rayEyeOrigin = new THREE.Vector3();
  private readonly _rayCamForward = new THREE.Vector3();
  private readonly _rayHitToEye = new THREE.Vector3();
  private readonly mirrorBaseCamPos = new THREE.Vector3();
  private readonly mirrorBaseCamQuat = new THREE.Quaternion();
  private readonly mirrorTargetCamPos = new THREE.Vector3();
  private readonly mirrorTargetCamQuat = new THREE.Quaternion();
  private readonly _mirrorAvatarPos = new THREE.Vector3();
  private readonly _mirrorLookTarget = new THREE.Vector3();
  private readonly _mirrorLookMat = new THREE.Matrix4();
  private lastSyncedBoardNight: boolean | null = null;
  private activeDialogue: ActiveDialogue | null = null;
  private activeOverlay: ActiveOverlayScreen = 'none';
  private day = 1;
  private hourFloat = START_HOUR;
  private health = 100;
  private maxHealth = 100;
  private stamina = 100;
  private maxStamina = 100;
  private lanternOil = 100;
  private maxLanternOil = 100;
  private lanternMode: LanternMode = 'off';
  private oilFlasks = 2;
  private emberAnnounced = false;
  private potionsCarried = 1;
  private maxPotions = 4;
  private maxIngredients = 18;
  private maxOilFlasks = MAX_OIL_FLASKS;
  private barkCoins = 35;
  private upgrades = createInitialUpgrades();
  private consumables = createInitialConsumables();
  private sprintBoostTimer = 0;
  private coldImmunityTimer = 0;
  // Efeitos temporários de frutinhas, estado aquático nos lagos e recarga da flora
  private berrySpeedTimer = 0;
  private berryRegenTimer = 0;
  private berryJumpTimer = 0;
  private waterZone: 'dry' | 'shallow' | 'deep' = 'dry';
  private submergedEye = false;
  private berryCooldowns = new Map<number, number>();
  private fruitTreeCooldowns = new Map<number, number>();
  // [Sons dos Animais do Mundo] Cooldowns para evitar spam sonoro de Shift/criaturas noturnas
  private sprintStartleCooldown = 0;
  private nightCreatureAudioCooldown = 8.0;
  private crouchToggled = false;
  private ctrlPressStartMs = 0;
  private ctrlHeldToCrouch = false;
  private ctrlConsumedUntoggle = false;
  private crouchProgress = 0;
  private stealthAnimalHintShown = false;
  private animalStealthHintText: string | null = null;
  private animalStealthHintTimer = 0;
  private polaroidFilmHintShown = false;
  private polaroidFilmHintText: string | null = null;
  private polaroidFilmHintTimer = 0;
  private activeCampfireIndices: number[] = pickCampfireIndicesForNight();
  private campfirePositions: Array<{ x: number; y: number; z: number }> = [];
  private nearCampfireWarmth = false;
  private campfireToastCooldown = 0;
  private prevNightPeriodForCampfires = false;
  private healAnimTimer = 0;
  private healAnimId = 0;
  private ingredients = createEmptyIngredients();
  private seeds: PlantSeedInventory = createEmptySeeds();
  private craftedPotions = createEmptyPotions();
  private shelfSlots: (ShelfSlotItem | null)[] = createEmptyShelfSlots();
  private packedBoxes: PackedBoxInventory = createEmptyPackedBoxes();
  private activeParcelTownId: TownId | null = null;
  private takeoffGraceTimer = 0;
  private fragileBreakCooldown = 0;
  private ceilingToastCooldown = 0;
  private dragonflyBankAngle = 0;
  private dragonflyParkBaseY = this.world.dragonflyRestPos.y;
  private activeMountKind: CoopMountKind = 'none';
  private giantFrogParkBaseY = this.world.giantFrogRestPos.y;
  private frogPlushSqueezeCount = 0;
  private coopBunkCollidersActive = false;
  private coopWorldSyncTimer = 0;
  private applyingRemoteWorldSync = false;
  private dragonflyCare: DragonflyCareState = createInitialDragonflyCareState();
  private wellCrankAnimKind: 'none' | 'lowering' | 'raising' = 'none';
  private wellCrankAnimTimer = 0;
  private readonly wellCrankAnimDuration = 0.65;
  private dragonflyPetAnimTimer = 0;
  private dragonflyPetCount = 0;
  private dragonflyGroundRunBlend = 0;
  private lastDragonflyStepDist = 0;
  private dehydratedSprintToastCooldown = 0;
  private bucketPourAnimTimer = 0;
  private hasWateringCan = false;
  private hasPolaroidCamera = false;
  private hasBestiaryKit = false;
  private hasRecipeBook = false;
  private bestiaryDiscoveredIds: BestiaryEntryId[] = [];
  private bestiaryLastSpread = 0;
  private bestiaryBookPhase: 'closed' | 'opening' | 'open' | 'closing' = 'closed';
  private bestiaryBookOpenProgress = 0;
  private bestiaryPendingCloseUnequip = false;
  private bestiaryFlipProgress = 0;
  private bestiaryFlipDirection = 1;
  private polaroidViewfinderActive = false;
  private polaroidEquipPhase: 'stored' | 'raising' | 'ready' | 'lowering' = 'stored';
  private polaroidRaiseProgress = 0;
  private polaroidZoom = 1.0;
  private polaroidFlashAlpha = 0;
  private polaroidDevelopTimer = 0;
  private polaroidFilmRemaining = POLAROID_FILM_CAPACITY;
  private polaroidReloadTimer = 0;
  private pendingGalleryPinSync = false;
  private studyPickupAnimTimer = 0;
  private deskPickupCamTimer = 0;
  private bestiaryAlertText: string | null = null;
  private bestiaryAlertTimer = 0;
  private bestiaryPhotos: Partial<Record<BestiaryEntryId, string>> = {};
  private bestiaryFallbackPhotoUrls: Partial<Record<BestiaryEntryId, string>> = {};
  private bestiaryPhotoImages: Partial<Record<BestiaryEntryId, HTMLCanvasElement | HTMLImageElement>> =
    {};
  private bestiaryPageBounds: BestiarySpreadScreenBounds | null = null;
  private recipeBookLastSpread = 0;
  private recipeBookPhase: 'closed' | 'opening' | 'open' | 'closing' = 'closed';
  private recipeBookOpenProgress = 0;
  private recipeBookPendingCloseUnequip = false;
  private recipeBookFlipProgress = 0;
  private recipeBookFlipDirection = 1;
  private recipeBookPageBounds: BestiarySpreadScreenBounds | null = null;
  private scenicPolaroidPhotos: ScenicPolaroidPhoto[] = [];
  private polaroidMemos: Record<string, PolaroidMemoMeta> = {};
  private activeGalleryPinId: string | null = null;
  private aimedGalleryPinId: string | null = null;
  private photoCaptureRT: THREE.WebGLRenderTarget;
  private photoCapturePixels = new Uint8Array(112 * 96 * 4);
  private hasRaincoat = false;
  private wearingRaincoat = false;
  private hasMushroomCoat = false;
  private wearingMushroomCoat = false;
  private coatEquipAnimTimer = 0;
  private soakedIntensity = 0;
  private coldState: ColdExposureState = createInitialColdExposureState();
  private cabinFireState: CabinFireState = createInitialCabinFireState();
  private cabinColdToastCooldown = 0;
  private sneezeCooldown = 0;
  private sneezeAnimTimer = 0;
  private sneezeAnimId = 0;
  private coldPersistTimer = 0;
  private wateringAnimTimer = 0;
  private gardenBeds: GardenBedStatus[] = createInitialGardenBeds();
  private leftHandItem: LeftHandItem = 'none';
  private equippedPotionId: PotionId | null = null;
  private equippedIngredientId: IngredientId | null = null;
  private emptyFlasks = 0;
  private backpackPhase: 'closed' | 'opening' | 'open' | 'closing' = 'closed';
  private backpackAnimProgress = 0;
  private backpackBasePitch = 0;
  private backpackRestPos = new THREE.Vector3();
  private backpackYaw = 0;
  private backpackHoveredEntry: BackpackItemEntry | null = null;
  private backpackEntries: BackpackItemEntry[] = [];
  private backpackSelectionMode: 'pointer' | 'keyboard' = 'pointer';
  private backpackEmpty = true;
  private backpackMouseNdc = new THREE.Vector2(0, 0);
  private cauldronIngredients: IngredientId[] = [];
  private discoveredIngredients = new Set<IngredientId>();
  private discoveredRecipes = new Set<RecipeId>();
  private packingBenchPotionId: PotionId | null = null;
  private packingBenchPotions: PotionId[] = [];
  private packingSealedFlashTimer = 0;
  private cabinOilCharges = MAX_CABIN_OIL_CHARGES;
  private carryingPurchasedOilBarrel = false;
  private completedDeliveriesCount = 0;
  private dayDeliveriesCount = 0;
  private tutorialCompleted = false;
  private tutorialReturnedToCabin = false;
  private tutorialRewardGranted = false;
  private tutorialProgress: TutorialProgressState = createInitialTutorialProgress();
  private lastTutorialDayRewardText: string | null = null;
  private activeContractOrderId: string | null = null;
  private activeContractOrderIds: string[] = [];
  private carriedParcels: CarriedParcel[] = [];
  private nextOrderSequence = 4;
  private lastSleepCanceledOrderCount = 0;
  private lastSleepRefundedPotionCount = 0;
  private deliveries: DeliveryOrder[] = createOrdersForDay(1, 1);
  private score = 0;
  private bestScore = 0;
  private dayStartSnapshot: {
    day: number;
    score: number;
    barkCoins: number;
    upgrades: ReturnType<typeof createInitialUpgrades>;
    consumables: ReturnType<typeof createInitialConsumables>;
    oilFlasks: number;
    potionsCarried: number;
    hasWateringCan: boolean;
    hasPolaroidCamera?: boolean;
    hasBestiaryKit?: boolean;
    hasRecipeBook?: boolean;
    bestiaryDiscoveredIds?: BestiaryEntryId[];
    bestiaryLastSpread?: number;
    polaroidFilmRemaining?: number;
    hasRaincoat?: boolean;
    wearingRaincoat?: boolean;
    hasMushroomCoat?: boolean;
    wearingMushroomCoat?: boolean;
    coldState?: ColdExposureState;
    sneezeCooldown?: number;
    emptyFlasks: number;
    completedDeliveriesCount: number;
    dayDeliveriesCount?: number;
    orderHistory?: OrderHistoryEntry[];
    tutorialCompleted: boolean;
    tutorialReturnedToCabin: boolean;
    tutorialProgress?: TutorialProgressState;
    activeContractOrderId: string | null;
    activeContractOrderIds?: string[];
    carriedParcels?: CarriedParcel[];
    nextOrderSequence?: number;
    deliveries: DeliveryOrder[];
    ingredients: ReturnType<typeof createEmptyIngredients>;
    seeds: PlantSeedInventory;
    craftedPotions: ReturnType<typeof createEmptyPotions>;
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
    dragonflyCare?: DragonflyCareState;
    cabinFireState?: CabinFireState;
  } | null = null;

  private raincoatReminderCooldown = 0;

  private settings: GameSettings = {
    headBobEnabled: true,
    ps1JitterEnabled: true,
    bottomHudHintsEnabled: loadStoredBottomHudHints(),
    muted: false,
    masterVolume: DEFAULT_AUDIO_VOLUME_SETTINGS.masterVolume,
    sfxVolume: DEFAULT_AUDIO_VOLUME_SETTINGS.sfxVolume,
    ambienceVolume: DEFAULT_AUDIO_VOLUME_SETTINGS.ambienceVolume,
    voicesVolume: DEFAULT_AUDIO_VOLUME_SETTINGS.voicesVolume,
    difficulty: 'normal',
    inputModePreference: 'auto',
    language: loadStoredLanguage(),
    graphicsQuality: loadStoredGraphicsQuality(),
  };
  private detectedControlMode: ActiveControlMode = detectInitialControlMode();

  private body: PlayerBodyState = {
    x: 0.2,
    y: 0,
    z: -0.3,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: Math.PI * 0.94,
    pitch: -0.04,
    grounded: true,
    coyoteTimer: 0.1,
    jumpBufferTimer: 0,
    walkDistance: 0,
    isMounted: false,
  };

  private keysHeld = new Set<string>();
  private touchMoveForward = 0;
  private touchMoveStrafe = 0;
  private touchSprintActive = false;
  private touchJumpHeld = false;
  private touchDescendHeld = false;
  private activeLookTouchId: number | null = null;
  private lastLookTouchX = 0;
  private lastLookTouchY = 0;
  private lookTouchStartX = 0;
  private lookTouchStartY = 0;
  private lookTouchMoved = false;
  private lastTouchEventTime = -Infinity;
  private jumpJustPressed = false;
  private struggleJustPressed = false;
  private interactJustPressed = false;
  private useOilFlaskJustPressed = false;
  private useSoundFlaskJustPressed = false;
  private useSweetJustPressed = false;
  private useSprintTonicJustPressed = false;
  private useHotTeaJustPressed = false;
  private useWarmElixirJustPressed = false;
  private isPointerLocked = false;
  private isDraggingLook = false;
  private pendingYawDelta = 0;
  private pendingPitchDelta = 0;

  private frameId = 0;
  private disposed = false;
  private webglContextLost = false;
  private mirrorFrameCounter = 0;
  private mirrorLastActive = false;
  private uiModalBlocked = false;
  private keybinds: KeybindMap = loadKeybinds();
  private onProgressPersist: ((progress: SerializableGameProgress, immediate?: boolean) => void) | null = null;
  private onAchievementsPersist: ((state: AchievementAccountState, immediate?: boolean) => void) | null = null;
  private achievementState: AchievementAccountState = createInitialAchievementState();
  private recentBadgeUnlock: HudSnapshot['recentBadgeUnlock'] = null;
  private recentBadgeTimer = 0;
  private recentBadgeSeq = 0;
  private townVisitCheckTimer = 0;
  private lastTimestamp = 0;
  private elapsed = 0;
  private hudEmitTimer = 0;
  private lastStepDist = 0;
  private toastMessage: string | null = null;
  private toastTimer = 0;
  private trauma = 0;
  private hitstopTimer = 0;
  private activePrompt: { label: string; hint: string; available: boolean } | null = null;
  private activeInteractable: InteractableInfo | null = null;
  private cabinLampOn = true;
  private cabinLampBrightness = 1;
  private highlightedShelfSlot: number | null = null;
  private activeShelfTarget: {
    kind: 'place' | 'take';
    slotIndex: number;
    item?: ShelfSlotItem;
    potionId?: PotionId;
  } | null = null;

  private readonly raycaster = new THREE.Raycaster();
  private readonly groundRaycaster = new THREE.Raycaster();
  private readonly _ndcCenter = new THREE.Vector2(0, 0);
  private readonly _tapNdc = new THREE.Vector2();
  private readonly _v1 = new THREE.Vector3();
  private readonly _v2 = new THREE.Vector3();
  private readonly _forward = new THREE.Vector3();
  private readonly _sunDir = new THREE.Vector3();
  private readonly _groundRayOrigin = new THREE.Vector3();
  private readonly _downDir = new THREE.Vector3(0, -1, 0);
  private readonly _topLights: (THREE.PointLight | null)[] = new Array(PS1_WORLD_LIGHT_COUNT).fill(null);
  private readonly _topLightDistSq = new Float64Array(PS1_WORLD_LIGHT_COUNT);
  private readonly _reinUpAxis = new THREE.Vector3(0, 1, 0);
  private readonly _reinCamRight = new THREE.Vector3();
  private readonly _reinStartPt = new THREE.Vector3();
  private readonly _reinEndPt = new THREE.Vector3();
  private readonly _reinPrevPt = new THREE.Vector3();
  private readonly _reinCurrPt = new THREE.Vector3();
  private readonly _reinDiff = new THREE.Vector3();
  private readonly pendingTimeoutIds = new Set<number>();
  private cauldronEvalCache: { key: string; lang: GameLanguage; result: CauldronEvalResult } | null = null;
  private gazeRaycastTimer = 0;
  private readonly _nearbyRaycastTargets: THREE.Object3D[] = [];
  private readonly _rayWorldPos = new THREE.Vector3();
  private readonly _matchedGazeHits: Array<{
    candidate: InteractableInfo;
    hit: THREE.Intersection<THREE.Object3D>;
  }> = [];
  private readonly _gazeCandidateHits: CabinRaycastCandidateHit[] = [];
  private interactableByIdMap: Map<string, InteractableInfo> | null = null;
  private lastHudFingerprint = '';

  constructor(container: HTMLElement, onHudUpdate: (snapshot: HudSnapshot) => void, autostart = false) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.isSoftwareGl = detectSoftwareGl();
    if (!hasStoredGraphicsQuality()) {
      this.settings.graphicsQuality = detectRecommendedGraphicsQuality({
        isSoftwareGl: this.isSoftwareGl,
        viewportWidth: container.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 1280),
        viewportHeight: container.clientHeight || (typeof window !== 'undefined' ? window.innerHeight : 720),
      });
    }

    try {
      const savedBest = localStorage.getItem(BEST_SCORE_KEY);
      if (savedBest) this.bestScore = Number(savedBest) || 0;
      const savedDifficulty = localStorage.getItem(DIFFICULTY_KEY);
      if (isValidDifficultyId(savedDifficulty)) {
        this.settings.difficulty = savedDifficulty;
      }
      const savedInputMode = localStorage.getItem(INPUT_MODE_KEY) as InputModePreference | null;
      if (savedInputMode && INPUT_MODE_ORDER.includes(savedInputMode)) {
        this.settings.inputModePreference = savedInputMode;
      }
      const savedCold = loadPersistedColdState();
      if (savedCold) {
        this.coldState = {
          exposure: savedCold.exposure,
          pendingCold: savedCold.pendingCold,
          hasCold: savedCold.hasCold,
          coldNightsRemaining:
            savedCold.coldNightsRemaining ?? (savedCold.hasCold ? COLD_DURATION_NIGHTS : 0),
        };
        this.sneezeCooldown =
          savedCold.hasCold && savedCold.sneezeCooldown <= 0
            ? rollNextSneezeDelay()
            : savedCold.sneezeCooldown;
      }
      const savedRaincoat = loadPersistedRaincoatState();
      if (savedRaincoat) {
        this.hasRaincoat = savedRaincoat.hasRaincoat;
        this.wearingRaincoat = savedRaincoat.hasRaincoat && savedRaincoat.wearingRaincoat;
      }
      const savedMushroomCoat = loadPersistedMushroomCoatState();
      if (savedMushroomCoat) {
        this.hasMushroomCoat = savedMushroomCoat.hasMushroomCoat;
        this.wearingMushroomCoat =
          savedMushroomCoat.hasMushroomCoat &&
          savedMushroomCoat.wearingMushroomCoat &&
          !this.wearingRaincoat;
      }
      const savedAudio = localStorage.getItem(AUDIO_SETTINGS_KEY);
      if (savedAudio) {
        const parsed = JSON.parse(savedAudio) as Partial<AudioVolumeSettings & { muted: boolean }>;
        const clampVol = (v: unknown, fb: number) =>
          typeof v === 'number' && Number.isFinite(v)
            ? Math.max(0, Math.min(1, Math.round(v * 100) / 100))
            : fb;
        this.settings.muted = Boolean(parsed.muted);
        this.settings.masterVolume = clampVol(
          parsed.masterVolume,
          DEFAULT_AUDIO_VOLUME_SETTINGS.masterVolume
        );
        this.settings.sfxVolume = clampVol(parsed.sfxVolume, DEFAULT_AUDIO_VOLUME_SETTINGS.sfxVolume);
        this.settings.ambienceVolume = clampVol(
          parsed.ambienceVolume,
          DEFAULT_AUDIO_VOLUME_SETTINGS.ambienceVolume
        );
        this.settings.voicesVolume = clampVol(
          parsed.voicesVolume,
          DEFAULT_AUDIO_VOLUME_SETTINGS.voicesVolume
        );
        this.audio.setMuted(this.settings.muted);
        this.audio.setVolumeSettings({
          masterVolume: this.settings.masterVolume,
          sfxVolume: this.settings.sfxVolume,
          ambienceVolume: this.settings.ambienceVolume,
          voicesVolume: this.settings.voicesVolume,
        });
      }
    } catch {
      // ignore
    }

    this.renderer = new THREE.WebGLRenderer({
      antialias: false,
      powerPreference: 'high-performance',
    });
    this.renderer.autoClear = false;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.setPixelRatio(1);
    this.renderer.shadowMap.enabled = false;

    const canvas = this.renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.imageRendering = 'pixelated';
    canvas.style.touchAction = 'none';
    canvas.setAttribute('data-testid', 'game-canvas');
    this.container.appendChild(canvas);

    this.ps1RenderTarget = new THREE.WebGLRenderTarget(426, 240, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      generateMipmaps: false,
      depthBuffer: true,
      type: this.renderer.capabilities.isWebGL2 ? THREE.HalfFloatType : THREE.UnsignedByteType,
    });
    this.ps1PostPass.setInputTexture(this.ps1RenderTarget.texture);

    this.mirrorRT = new THREE.WebGLRenderTarget(340, 192, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      generateMipmaps: false,
      depthBuffer: true,
      type: this.renderer.capabilities.isWebGL2 ? THREE.HalfFloatType : THREE.UnsignedByteType,
    });
    this.world.cabinMirror.reflectionUniforms.tReflection.value = this.mirrorRT.texture;

    this.photoCaptureRT = new THREE.WebGLRenderTarget(112, 96, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      generateMipmaps: false,
      depthBuffer: true,
      type: THREE.UnsignedByteType,
    });
    this.bestiaryPhotos = loadBestiaryPhotosCache();
    this.scenicPolaroidPhotos = loadScenicPolaroidsCache();
    this.polaroidMemos = loadPolaroidMemosCache();
    this.prewarmBookCaches();
    this.viewmodel.setLanguage(this.settings.language);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = this.settings.language === 'en' ? 'en' : 'pt-BR';
    }
    this.world.syncTownSignsLanguage(this.settings.language);
    this.world.signposts.forEach((sp) => {
      sp.refreshSign(sp.inFogZone, 0, sp.revealProgress, this.settings.language);
    });
    this.syncPhotoGalleryBoard();
    this.syncCabinFireVisuals();
    this.syncEffectiveColdCaps(true);

    this.scene = new THREE.Scene();
    this.fog = new THREE.Fog(0x735b46, 15, 62);
    this.scene.fog = this.fog;
    this.scene.background = new THREE.Color(0x695443);

    this.camera = new THREE.PerspectiveCamera(70, 16 / 9, CAMERA_NEAR_PLANE, 165);
    this.camera.rotation.order = 'YXZ';

    this.hemiLight = new THREE.HemisphereLight(0xb8966e, 0x2f3b26, 0.72);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffc673, 1.5);
    this.sunLight.position.set(18, 22, -16);
    this.sunLight.castShadow = false;
    this.scene.add(this.sunLight);

    this.playerLanternLight = new THREE.PointLight(0xff9a3d, 4.0, 26, 1.45);
    this.scene.add(this.playerLanternLight);

    this.scene.add(this.world.root);
    this.protagonist.applyAppearance(this.playerAppearance);
    this.protagonist.group.visible = false;
    this.scene.add(this.protagonist.group);
    this.scene.add(this.backpackRig.root);

    this.particleGeo = new THREE.BufferGeometry();
    for (let i = 0; i < this.particleCount; i++) {
      this.respawnParticle(i, true);
    }
    this.particleGeo.setAttribute('position', new THREE.BufferAttribute(this.particlePositions, 3));
    this.particleMat = new THREE.PointsMaterial({
      color: 0xa8a29e,
      size: 0.28,
      transparent: true,
      opacity: 0.45,
    });
    this.particlePoints = new THREE.Points(this.particleGeo, this.particleMat);
    this.particlePoints.frustumCulled = false;
    this.scene.add(this.particlePoints);

    // Pooled PS1 rain streaks (LineSegments for 1 draw call)
    for (let i = 0; i < this.rainCount; i++) {
      const idx = i * 3;
      this.rainDropWorldPos[idx] = (Math.random() - 0.5) * 36;
      this.rainDropWorldPos[idx + 1] = (Math.random() - 0.5) * 24 + 4;
      this.rainDropWorldPos[idx + 2] = (Math.random() - 0.5) * 36;
      this.rainDropSpeedScale[i] = 0.84 + Math.random() * 0.34;
    }
    this.rainGeo = new THREE.BufferGeometry();
    this.rainGeo.setAttribute('position', new THREE.BufferAttribute(this.rainLinePositions, 3));
    this.rainGeo.setDrawRange(0, 0);
    this.rainMat = new THREE.LineBasicMaterial({
      color: 0xaec8eb,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    this.rainLines = new THREE.LineSegments(this.rainGeo, this.rainMat);
    this.rainLines.frustumCulled = false;
    this.rainLines.visible = false;
    this.scene.add(this.rainLines);

    // Pooled PS1 winter snow particles (Points for 1 draw call, zero allocs)
    for (let i = 0; i < this.snowCount; i++) {
      const idx = i * 3;
      this.snowWorldPos[idx] = (Math.random() - 0.5) * 34;
      this.snowWorldPos[idx + 1] = (Math.random() - 0.5) * 22 + 4;
      this.snowWorldPos[idx + 2] = (Math.random() - 0.5) * 34;
      this.snowSpeedScale[i] = 0.72 + Math.random() * 0.55;
    }
    const snowCanvas = document.createElement('canvas');
    snowCanvas.width = 8;
    snowCanvas.height = 8;
    const snowCtx = snowCanvas.getContext('2d')!;
    snowCtx.clearRect(0, 0, 8, 8);
    snowCtx.fillStyle = '#ffffff';
    snowCtx.fillRect(3, 1, 2, 6);
    snowCtx.fillRect(1, 3, 6, 2);
    snowCtx.fillStyle = '#d6e9ff';
    snowCtx.fillRect(2, 2, 1, 1);
    snowCtx.fillRect(5, 2, 1, 1);
    snowCtx.fillRect(2, 5, 1, 1);
    snowCtx.fillRect(5, 5, 1, 1);
    this.snowTex = new THREE.CanvasTexture(snowCanvas);
    this.snowTex.minFilter = THREE.NearestFilter;
    this.snowTex.magFilter = THREE.NearestFilter;
    this.snowTex.generateMipmaps = false;

    this.snowGeo = new THREE.BufferGeometry();
    this.snowGeo.setAttribute('position', new THREE.BufferAttribute(this.snowFlakePositions, 3));
    this.snowGeo.setDrawRange(0, 0);
    this.snowMat = new THREE.PointsMaterial({
      color: 0xf4f9ff,
      map: this.snowTex,
      size: 0.22,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      alphaTest: 0.2,
    });
    this.snowPoints = new THREE.Points(this.snowGeo, this.snowMat);
    this.snowPoints.frustumCulled = false;
    this.snowPoints.visible = false;
    this.scene.add(this.snowPoints);

    // Pooled 3D jagged lightning bolt (fog: false so distant horizon bolts shine through night fog)
    this.boltGeo = new THREE.BufferGeometry();
    this.boltGeo.setAttribute('position', new THREE.BufferAttribute(this.boltPositions, 3));
    this.boltGeo.setDrawRange(0, 0);
    this.boltMat = new THREE.LineBasicMaterial({
      color: 0xe3f2ff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      fog: false,
    });
    this.boltLines = new THREE.LineSegments(this.boltGeo, this.boltMat);
    this.boltLines.frustumCulled = false;
    this.boltLines.visible = false;
    this.scene.add(this.boltLines);

    // 3D pixelated night-sky title ("ENTREGAS NOTURNAS" / "NIGHT DELIVERIES")
    this.skyTitleCanvas = document.createElement('canvas');
    this.skyTitleCanvas.width = SKY_TITLE_CANVAS_WIDTH;
    this.skyTitleCanvas.height = SKY_TITLE_CANVAS_HEIGHT;
    this.skyTitleTex = new THREE.CanvasTexture(this.skyTitleCanvas);
    this.skyTitleTex.colorSpace = THREE.SRGBColorSpace;
    this.skyTitleTex.minFilter = THREE.NearestFilter;
    this.skyTitleTex.magFilter = THREE.NearestFilter;
    this.skyTitleTex.generateMipmaps = false;
    this.skyTitleGeo = new THREE.PlaneGeometry(1, 1);
    this.skyTitleMat = new THREE.MeshBasicMaterial({
      map: this.skyTitleTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      depthTest: true,
      fog: true,
      side: THREE.DoubleSide,
    });
    this.skyTitleMat.customProgramCacheKey = () => 'sky-title-mist-v1';
    this.skyTitleMat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <fog_fragment>',
        `
        #ifdef USE_FOG
          float titleFogFactor = smoothstep(fogNear, max(fogFar * 2.75, 56.0), vFogDepth) * 0.4;
          gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, titleFogFactor);
        #endif
        `
      );
    };
    this.skyTitleMesh = new THREE.Mesh(this.skyTitleGeo, this.skyTitleMat);
    this.skyTitleMesh.visible = false;
    this.skyTitleMesh.frustumCulled = false;
    this.scene.add(this.skyTitleMesh);
    this.updateSkyTitleTexture();
    this.syncSkyTitleScale();
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready
        .then(() => {
          if (!this.disposed) this.updateSkyTitleTexture();
        })
        .catch(() => {});
    }

    this.syncAllGardenVisuals();
    const initialQuality = this.settings.graphicsQuality ?? 'high';
    this.ps1Uniforms.uMaxWorldLights.value =
      GRAPHICS_QUALITY_PRESETS[initialQuality].maxWorldLights;

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.handleResize();
    this.bindEvents();

    if (autostart) {
      this.startNewGame();
    } else {
      this.setMode('title');
    }

    this.lastTimestamp = performance.now();
    this.loop(this.lastTimestamp);
  }

  private respawnParticle(i: number, randomAge = false) {
    const idx = i * 3;
    this.particlePositions[idx] = this.world.chimneySmokeOrigin.x + (Math.random() - 0.5) * 0.4;
    this.particlePositions[idx + 1] = this.world.chimneySmokeOrigin.y + (randomAge ? Math.random() * 4 : 0);
    this.particlePositions[idx + 2] = this.world.chimneySmokeOrigin.z + (Math.random() - 0.5) * 0.4;
    this.particleVelocities[idx] = (Math.random() - 0.5) * 0.35;
    this.particleVelocities[idx + 1] = 0.8 + Math.random() * 0.5;
    this.particleVelocities[idx + 2] = (Math.random() - 0.5) * 0.35;
    this.particleAges[i] = randomAge ? Math.random() * 4 : 0;
  }

  private syncAllGardenVisuals() {
    for (const bed of this.gardenBeds) {
      this.world.plantBeds.get(bed.id)?.syncVisual(bed);
    }
    this.world.wateringCanProp.visible = !this.hasWateringCan;
    this.world.syncRaincoatRack(!this.hasRaincoat);
    this.world.syncMushroomCoatRack(!this.hasMushroomCoat);
    this.world.syncPolaroidCameraDeskProp(!this.hasPolaroidCamera);
    this.world.syncStudyDeskKit(!this.hasBestiaryKit);
    this.world.syncRecipeBookDeskProp(!this.hasRecipeBook);
  }

  private setMode(next: GameMode) {
    this.mode = next;
    document.body.dataset.state = next;
    if (next !== 'playing') {
      this.jumpscareTimer = 0;
      this.jumpscarePendingDeath = false;
      this.audio.stopJumpscareScreamCry();
      this.audio.stopNightSuspenseAudio();
      this.activeStation = 'none';
      this.activeBedId = null;
      this.activeOrderBoardOrderId = null;
      this.activeOrderBoardSlotIndex = null;
      this.highlightedOrderBoardSlot = null;
      this.activeOrderBoardTarget = null;
      this.orderBoardFocusPhase = 'idle';
      this.orderBoardZoomProgress = 0;
      if (this.mirrorFocusPhase !== 'idle') {
        this.mirrorFocusPhase = 'idle';
        this.mirrorFocusProgress = 0;
        this.mirrorSpinOffset = 0;
        this.mirrorCrouchPreview = false;
        this.mirrorCrouchProgress = 0;
        this.mirrorWalkSpeed = 0;
        this.mirrorJumpY = 0;
        this.mirrorJumpVy = 0;
        this.mirrorJumpGrounded = true;
        this.protagonistJumpPrepTimer = 0;
        this.protagonistLandingImpact = 0;
        this.camera.position.copy(this.mirrorBaseCamPos);
        this.camera.quaternion.copy(this.mirrorBaseCamQuat);
        if (Math.abs(this.camera.fov - 70) > 0.01) {
          this.camera.fov = 70;
          this.camera.updateProjectionMatrix();
        }
        this.camera.updateMatrixWorld();
      }
      this.activeDialogue = null;
      this.activeOverlay = 'none';
      this.closePolaroidViewfinder(false, true);
      this.snapCloseBackpack3D();
      this.keysHeld.clear();
      this.resetTouchInputs();
      this.isDraggingLook = false;
      this.audio.silenceDragonflyFlightAudio();
      this.audio.setCutsceneAmbienceDucked(false);
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock?.();
      }
    }
    if (next === 'title') {
      const titlePose = computeTitleOrbitCameraPose(
        this.elapsed,
        groundHeightAt(CABIN_CENTER.x, CABIN_CENTER.z)
      );
      this.camera.position.set(titlePose.x, titlePose.y, titlePose.z);
      this.camera.lookAt(titlePose.lookAtX, titlePose.lookAtY, titlePose.lookAtZ);
      this.camera.updateMatrixWorld();
    }
    this.emitHud();
  }

  public startNewGame() {
    this.clearPendingTimeouts();
    this.resetRoadGiantEncounter(true);
    this.narrativeCutscenesSeen = {};
    this.monsterPhotosTaken = 0;
    this.hardNightTracker = createInitialHardNightTracker();
    this.resetTransientNarrativeCutscenes();
    this.updateSkyTitleTexture();
    this.day = 1;
    syncTownRecipientsForDay(this.world.townResidents, this.day);
    this.score = 0;
    this.oilFlasks = 2;
    this.barkCoins = 35;
    this.upgrades = createInitialUpgrades();
    this.consumables = createInitialConsumables();
    this.sprintBoostTimer = 0;
    this.coldImmunityTimer = 0;
    this.world.shortcutMarkersGroup.visible = false;
    this.ingredients = createEmptyIngredients();
    this.seeds = createEmptySeeds();
    this.craftedPotions = createEmptyPotions();
    this.shelfSlots = createEmptyShelfSlots();
    this.packedBoxes = createEmptyPackedBoxes();
    this.carriedParcels = [];
    this.activeContractOrderIds = [];
    this.activeContractOrderId = null;
    this.nextOrderSequence = 4;
    this.droppedParcel = null;
    this.stolenParcel = null;
    this.cauldronIngredients = [];
    this.discoveredIngredients = new Set<IngredientId>();
    this.discoveredRecipes = new Set<RecipeId>();
    this.packingBenchPotionId = null;
    this.packingBenchPotions = [];
    this.packingSealedFlashTimer = 0;
    this.cabinOilCharges = MAX_CABIN_OIL_CHARGES;
    this.carryingPurchasedOilBarrel = false;
    this.dragonflyCare = createInitialDragonflyCareState();
    this.wellCrankAnimKind = 'none';
    this.wellCrankAnimTimer = 0;
    this.dragonflyPetAnimTimer = 0;
    this.dragonflyGroundRunBlend = 0;
    this.lastDragonflyStepDist = 0;
    this.dehydratedSprintToastCooldown = 0;
    this.bucketPourAnimTimer = 0;
    this.world.syncWaterWell(this.dragonflyCare.wellBucketState);
    this.hasWateringCan = false;
    this.hasPolaroidCamera = false;
    this.hasBestiaryKit = false;
    this.hasRecipeBook = false;
    this.bestiaryDiscoveredIds = [];
    this.bestiaryLastSpread = 0;
    this.bestiaryBookPhase = 'closed';
    this.bestiaryBookOpenProgress = 0;
    this.bestiaryPendingCloseUnequip = false;
    this.bestiaryFlipProgress = 0;
    this.recipeBookLastSpread = 0;
    this.recipeBookPhase = 'closed';
    this.recipeBookOpenProgress = 0;
    this.recipeBookPendingCloseUnequip = false;
    this.recipeBookFlipProgress = 0;
    this.recipeBookPageBounds = null;
    this.polaroidViewfinderActive = false;
    this.polaroidEquipPhase = 'stored';
    this.polaroidRaiseProgress = 0;
    this.polaroidZoom = 1.0;
    this.polaroidFlashAlpha = 0;
    this.polaroidDevelopTimer = 0;
    this.polaroidFilmRemaining = POLAROID_FILM_CAPACITY;
    this.polaroidReloadTimer = 0;
    this.viewmodel.setPolaroidFilmStatus(this.polaroidFilmRemaining, POLAROID_FILM_CAPACITY);
    this.pendingGalleryPinSync = false;
    this.scenicPolaroidPhotos = [];
    this.polaroidMemos = {};
    this.activeGalleryPinId = null;
    this.aimedGalleryPinId = null;
    saveScenicPolaroidsCache(this.scenicPolaroidPhotos);
    savePolaroidMemosCache(this.polaroidMemos);
    this.studyPickupAnimTimer = 0;
    this.deskPickupCamTimer = 0;
    this.bestiaryAlertText = null;
    this.bestiaryAlertTimer = 0;
    this.crouchToggled = false;
    this.ctrlHeldToCrouch = false;
    this.ctrlConsumedUntoggle = false;
    this.crouchProgress = 0;
    this.stealthAnimalHintShown = false;
    this.animalStealthHintText = null;
    this.animalStealthHintTimer = 0;
    this.polaroidFilmHintShown = false;
    this.polaroidFilmHintText = null;
    this.polaroidFilmHintTimer = 0;
    this.camera.fov = 70;
    this.camera.updateProjectionMatrix();
    this.hasRaincoat = false;
    this.wearingRaincoat = false;
    this.hasMushroomCoat = false;
    this.wearingMushroomCoat = false;
    this.coatEquipAnimTimer = 0;
    this.soakedIntensity = 0;
    this.coldState = createInitialColdExposureState();
    this.cabinFireState = createInitialCabinFireState();
    this.cabinColdToastCooldown = 0;
    this.sneezeCooldown = 0;
    this.sneezeAnimTimer = 0;
    this.coldPersistTimer = 0;
    this.persistColdState();
    this.persistRaincoatState();
    this.persistMushroomCoatState();
    this.emptyFlasks = 0;
    this.completedDeliveriesCount = 0;
    this.dayDeliveriesCount = 0;
    this.townReputation = createInitialTownReputation();
    this.orderHistory = [];
    this.activeOrderStampEvent = null;
    this.pendingPostWakeStampEvent = null;
    this.orderStampQueue = [];
    this.processedOrderStampIds.clear();
    this.wrongDeliveryCooldowns.clear();
    this.crystalFocusPhase = 'idle';
    this.crystalFocusProgress = 0;
    this.crystalScreenBounds = [];
    if (this.mirrorFocusPhase !== 'idle' && Math.abs(this.camera.fov - 70) > 0.01) {
      this.camera.fov = 70;
      this.camera.updateProjectionMatrix();
    }
    this.mirrorFocusPhase = 'idle';
    this.mirrorFocusProgress = 0;
    this.mirrorSpinOffset = 0;
    this.mirrorCrouchPreview = false;
    this.mirrorCrouchProgress = 0;
    this.mirrorWalkDistance = 0;
    this.mirrorWalkSpeed = 0;
    this.mirrorJumpY = 0;
    this.mirrorJumpVy = 0;
    this.mirrorJumpGrounded = true;
    this.protagonistJumpPrepTimer = 0;
    this.protagonistLandingImpact = 0;
    this.protagonistJumpParity = 1;
    this.prevProtagonistGrounded = true;
    this.prevProtagonistAirVy = 0;
    this.prevMainProtagonistYaw = 0;
    this.cameraMode = 'first_person';
    this.thirdPersonTargetDist = THIRD_PERSON_DEFAULT_DIST;
    this.thirdPersonCurrentDist = THIRD_PERSON_DEFAULT_DIST;
    this.thirdPersonClippedDist = THIRD_PERSON_DEFAULT_DIST;
    this.syncTownCrystalsVisual();
    this.tutorialCompleted = false;
    this.tutorialReturnedToCabin = false;
    this.tutorialRewardGranted = false;
    this.tutorialProgress = createInitialTutorialProgress();
    this.lastTutorialDayRewardText = null;
    this.gardenBeds = createInitialGardenBeds();
    this.cabinLampOn = true;
    this.cabinLampBrightness = 1;
    this.world.cabinDecor.setDoorOpenImmediate(false);
    syncCabinDoorCollider(this.cabinDoorCollider, 0);
    this.resetForNewDay(false, false);
    this.prewarmBookCaches();
    this.placeBodyBesideBed();
    this.captureDayStartSnapshot();
    this.wakeCutsceneToastOverride = null;
    this.startWakeCutscene();
    this.triggerNarrativeCutscene('opening');
    this.setMode('playing');
    this.audio.startAmbience();
    this.notifyProgressChanged(true);
  }

  public startNextDay() {
    this.cancelWakeCutscene();
    this.resetTransientNarrativeCutscenes();
    const gotTutorialReward = this.tutorialRewardGranted;
    const rewardSummary = this.lastTutorialDayRewardText;
    this.tutorialRewardGranted = false;
    this.lastTutorialDayRewardText = null;
    const prevSeason = getSeasonForDay(this.day);
    this.day += 1;
    const nextSeason = getSeasonForDay(this.day);
    if (nextSeason !== prevSeason) {
      const seasonTitle = getSeasonLabel(nextSeason, this.settings.language);
      this.showToast(
        this.t(
          `Uma nova estação começou: ${seasonTitle}!`,
          `A new season has begun: ${seasonTitle}!`
        )
      );
    }
    syncTownRecipientsForDay(this.world.townResidents, this.day);
    const fireNight = advanceCabinFireNight(this.cabinFireState);
    this.cabinFireState = fireNight.nextState;
    if (
      fireNight.extinguished &&
      this.coldImmunityTimer <= 0 &&
      !this.wearingMushroomCoat &&
      !this.coldState.hasCold
    ) {
      this.coldState.pendingCold = true;
    }
    const coldTransition = resolveDayTransitionCold(this.coldState);
    this.sneezeCooldown = coldTransition.hasCold ? rollNextSneezeDelay() : 0;
    this.sneezeAnimTimer = 0;
    this.wearingRaincoat = false;
    this.persistColdState();
    this.persistRaincoatState();
    this.persistMushroomCoatState();
    const hydrationTransition = advanceDragonflyHydrationNight(this.dragonflyCare);
    this.dragonflyCare = hydrationTransition.nextState;
    this.resetForNewDay(true, false);
    this.placeBodyBesideBed();
    this.captureDayStartSnapshot();

    const matured = this.maturedBedsToastCount;
    const canceledOnSleep = this.lastSleepCanceledOrderCount;
    const refundedOnSleep = this.lastSleepRefundedPotionCount;
    const coldWakeupToast = getColdWakeupToast(this.settings.language);
    let wakeToast: string;
    if (coldTransition.becameCold) {
      wakeToast =
        gotTutorialReward && rewardSummary
          ? `${rewardSummary}! ${coldWakeupToast}`
          : coldWakeupToast;
    } else if (gotTutorialReward && rewardSummary) {
      wakeToast =
        matured > 0
          ? this.t(
              `${rewardSummary}! (${matured} canteiro(s) cresceu(ram))`,
              `${rewardSummary}! (${matured} garden bed(s) grew)`
            )
          : `${rewardSummary}!`;
    } else if (coldTransition.recovered) {
      wakeToast =
        matured > 0
          ? this.t(
              `Dia ${this.day}: você acordou curado do resfriado! (${matured} canteiro(s) cresceu(ram))`,
              `Day ${this.day}: you woke up cured of your cold! (${matured} garden bed(s) grew)`
            )
          : this.t(
              `Dia ${this.day}: uma boa noite de sono curou seu resfriado!`,
              `Day ${this.day}: a good night's sleep cured your cold!`
            );
    } else {
      wakeToast =
        matured > 0
          ? this.t(
              `Dia ${this.day}: ${matured} canteiro(s) cresceu(ram)! Colete ingredientes até o anoitecer.`,
              `Day ${this.day}: ${matured} garden bed(s) grew! Gather ingredients until dusk.`
            )
          : this.t(
              `Dia ${this.day}: tarde tranquila na cabana — colete ingredientes até o anoitecer!`,
              `Day ${this.day}: quiet afternoon at the cabin — gather ingredients until dusk!`
            );
    }

    if (canceledOnSleep > 0) {
      wakeToast +=
        refundedOnSleep > 0
          ? this.t(
              ` ${canceledOnSleep} pedido(s) não entregue(s) foram cancelados ao dormir e ${refundedOnSleep} poção(ões) voltaram para a bolsa.`,
              ` ${canceledOnSleep} undelivered order(s) were canceled on sleep and ${refundedOnSleep} potion(s) returned to your bag.`
            )
          : this.t(
              ` ${canceledOnSleep} pedido(s) não entregue(s) foram cancelados ao dormir.`,
              ` ${canceledOnSleep} undelivered order(s) were canceled on sleep.`
            );
    }

    if (!coldTransition.becameCold && coldTransition.hasCold) {
      wakeToast += this.t(
        ` Resfriado ativo (${coldTransition.coldNightsRemaining}/${COLD_DURATION_NIGHTS} noites restantes — tome Chá Quente [H] ou aguarde curar).`,
        ` Cold active (${coldTransition.coldNightsRemaining}/${COLD_DURATION_NIGHTS} night(s) left — drink Hot Tea [H] or rest to recover).`
      );
    }
    if (fireNight.extinguished) {
      wakeToast += this.t(
        ' A fogueira da cabana apagou! Colete gravetos na floresta para reacender o caldeirão.',
        ' The cabin hearth went out! Gather sticks in the forest to relight the cauldron.'
      );
    }

    if (hydrationTransition.becameDehydrated) {
      wakeToast += this.t(
        ' Atenção: sua libélula ficou 2 dias sem água e perdeu o voo rápido no [Shift]! Dê água do poço.',
        ' Warning: your dragonfly went 2 days without water and lost [Shift] fast flight! Give her water from the well.'
      );
    }

    this.wakeCutsceneToastOverride = wakeToast;
    this.startWakeCutscene();
    this.setMode('playing');
    this.notifyProgressChanged(true);
    if (!this.applyingRemoteWorldSync && this.coopManager?.isConnected()) {
      this.sendCoopWorldSync('advance_day');
      this.coopManager.sendActionEvent('advance_day');
    }
  }

  public restartCurrentDay(options?: { playWakeCutscene?: boolean; deathRespawn?: boolean }) {
    this.cancelWakeCutscene();
    this.resetTransientNarrativeCutscenes();
    this.resetRoadGiantEncounter(true);
    this.jumpscareTimer = 0;
    this.jumpscarePendingDeath = false;
    this.audio.stopJumpscareScreamCry();
    if (!this.dayStartSnapshot) {
      this.startNewGame();
      return;
    }
    const snap = this.dayStartSnapshot;
    this.day = snap.day;
    syncTownRecipientsForDay(this.world.townResidents, this.day);
    this.score = snap.score;
    this.barkCoins = snap.barkCoins;
    this.upgrades = { ...snap.upgrades };
    this.consumables = { ...snap.consumables };
    this.oilFlasks = snap.oilFlasks;
    this.potionsCarried = snap.potionsCarried;
    this.hasWateringCan = snap.hasWateringCan;
    this.hasPolaroidCamera =
      snap.hasPolaroidCamera !== undefined
        ? Boolean(snap.hasPolaroidCamera)
        : Boolean(snap.hasBestiaryKit);
    this.hasBestiaryKit = Boolean(snap.hasBestiaryKit);
    this.hasRecipeBook = Boolean(snap.hasRecipeBook);
    this.bestiaryDiscoveredIds = snap.bestiaryDiscoveredIds
      ? [...snap.bestiaryDiscoveredIds]
      : [];
    this.bestiaryLastSpread = clampBestiarySpread(snap.bestiaryLastSpread ?? 0);
    this.polaroidFilmRemaining =
      typeof snap.polaroidFilmRemaining === 'number'
        ? Math.max(0, Math.min(POLAROID_FILM_CAPACITY, Math.floor(snap.polaroidFilmRemaining)))
        : POLAROID_FILM_CAPACITY;
    this.polaroidReloadTimer = 0;
    this.viewmodel.setPolaroidFilmStatus(this.polaroidFilmRemaining, POLAROID_FILM_CAPACITY);
    this.hydrateBestiaryPhotoImages();
    this.hasRaincoat = Boolean(snap.hasRaincoat);
    this.wearingRaincoat = false;
    this.hasMushroomCoat = Boolean(snap.hasMushroomCoat);
    this.wearingMushroomCoat = Boolean(snap.hasMushroomCoat && snap.wearingMushroomCoat);
    this.coatEquipAnimTimer = 0;
    this.soakedIntensity = 0;
    this.coldState = snap.coldState
      ? { ...snap.coldState }
      : createInitialColdExposureState();
    this.sneezeCooldown =
      snap.sneezeCooldown ?? (this.coldState.hasCold ? rollNextSneezeDelay() : 0);
    this.sneezeAnimTimer = 0;
    this.persistColdState();
    this.persistRaincoatState();
    this.persistMushroomCoatState();
    this.emptyFlasks = snap.emptyFlasks;
    this.completedDeliveriesCount = snap.completedDeliveriesCount;
    this.dayDeliveriesCount = snap.dayDeliveriesCount ?? 0;
    if (snap.orderHistory) {
      this.orderHistory = snap.orderHistory.map((h) => ({ ...h }));
    }
    this.tutorialCompleted = snap.tutorialCompleted;
    this.tutorialReturnedToCabin = snap.tutorialReturnedToCabin;
    this.tutorialRewardGranted = false;
    this.lastTutorialDayRewardText = null;
    this.tutorialProgress = sanitizeTutorialProgress(snap.tutorialProgress, {
      day: snap.day,
      tutorialCompleted: snap.tutorialCompleted,
    });
    this.activeContractOrderId = snap.activeContractOrderId;
    this.deliveries = snap.deliveries.map((d) => ({ ...d }));
    this.activeContractOrderIds = snap.activeContractOrderIds
      ? [...snap.activeContractOrderIds]
      : snap.activeContractOrderId
      ? [snap.activeContractOrderId]
      : [];
    this.carriedParcels = snap.carriedParcels
      ? snap.carriedParcels.map((p) => ({ ...p }))
      : [];
    this.nextOrderSequence = snap.nextOrderSequence ?? Math.max(4, this.completedDeliveriesCount + 4);
    this.ingredients = { ...snap.ingredients };
    this.seeds = { ...snap.seeds };
    this.craftedPotions = { ...snap.craftedPotions };
    this.shelfSlots = [...snap.shelfSlots];
    this.packedBoxes = { ...snap.packedBoxes };
    this.gardenBeds = snap.gardenBeds.map((b) => ({ ...b }));
    this.cauldronIngredients = [...snap.cauldronIngredients];
    this.discoveredIngredients = new Set<IngredientId>(snap.discoveredIngredients);
    this.discoveredRecipes = new Set<RecipeId>(snap.discoveredRecipes);
    this.packingBenchPotions = snap.packingBenchPotions
      ? [...snap.packingBenchPotions]
      : snap.packingBenchPotionId
      ? [snap.packingBenchPotionId]
      : [];
    this.packingBenchPotionId = this.packingBenchPotions[0] ?? null;
    this.packingSealedFlashTimer = 0;
    this.cabinOilCharges = snap.cabinOilCharges;
    this.carryingPurchasedOilBarrel = snap.carryingPurchasedOilBarrel;
    this.dragonflyCare = snap.dragonflyCare
      ? sanitizeDragonflyCareState(snap.dragonflyCare)
      : createInitialDragonflyCareState();
    this.cabinFireState = snap.cabinFireState
      ? sanitizeCabinFireState(snap.cabinFireState)
      : createInitialCabinFireState();
    this.cabinColdToastCooldown = 0;
    this.resetForNewDay(false, this.activeContractOrderIds.length > 0);

    const playCutscene = Boolean(
      options?.playWakeCutscene || options?.deathRespawn || this.day === 1
    );
    this.placeBodyBesideBed();
    if (playCutscene) {
      this.wakeCutsceneToastOverride = options?.deathRespawn
        ? this.t(
            `Você caiu na escuridão e acordou na cama — Dia ${this.day} reiniciado!`,
            `You fell in the darkness and woke back in bed — Day ${this.day} restarted!`
          )
        : this.day === 1
        ? null
        : this.t(
            `Dia ${this.day} reiniciado — recupere o fôlego na cabana!`,
            `Day ${this.day} restarted — catch your breath at the cabin!`
          );
      this.startWakeCutscene();
    }

    this.setMode('playing');
    this.audio.startAmbience();
    this.notifyProgressChanged(true);
    if (!playCutscene) {
      this.showToast(
        this.t(
          `Dia ${this.day} reiniciado — recupere o fôlego na cabana!`,
          `Day ${this.day} restarted — catch your breath at the cabin!`
        )
      );
    }
  }

  private resetRoadGiantEncounter(clearNightHistory = true) {
    const prevTriggeredDay = clearNightHistory ? null : this.roadGiantState.lastTriggeredDay;
    this.roadGiantState = createRoadGiantState();
    this.roadGiantState.lastTriggeredDay = prevTriggeredDay;
    this.roadGiantLastHudWarning = false;
    this.roadGiantLastHudBlackout = false;
    animateRoadGiantVisual(this.world.roadGiant, this.roadGiantState);
  }

  private handlePlayerDeath() {
    this.resetRoadGiantEncounter(true);
    this.jumpscareTimer = 0;
    this.jumpscarePendingDeath = false;
    this.audio.stopJumpscareScreamCry();
    this.trauma = 0;
    this.hitstopTimer = 0;
    this.restartCurrentDay({ playWakeCutscene: true, deathRespawn: true });
  }

  private captureDayStartSnapshot() {
    this.dayStartSnapshot = {
      day: this.day,
      score: this.score,
      barkCoins: this.barkCoins,
      upgrades: { ...this.upgrades },
      consumables: { ...this.consumables },
      oilFlasks: this.oilFlasks,
      potionsCarried: this.potionsCarried,
      hasWateringCan: this.hasWateringCan,
      hasPolaroidCamera: this.hasPolaroidCamera,
      hasBestiaryKit: this.hasBestiaryKit,
      hasRecipeBook: this.hasRecipeBook,
      bestiaryDiscoveredIds: [...this.bestiaryDiscoveredIds],
      bestiaryLastSpread: this.bestiaryLastSpread,
      polaroidFilmRemaining: this.polaroidFilmRemaining,
      hasRaincoat: this.hasRaincoat,
      wearingRaincoat: this.wearingRaincoat,
      hasMushroomCoat: this.hasMushroomCoat,
      wearingMushroomCoat: this.wearingMushroomCoat,
      coldState: { ...this.coldState },
      sneezeCooldown: this.sneezeCooldown,
      emptyFlasks: this.emptyFlasks,
      completedDeliveriesCount: this.completedDeliveriesCount,
      dayDeliveriesCount: this.dayDeliveriesCount,
      orderHistory: this.orderHistory.map((h) => ({ ...h })),
      tutorialCompleted: this.tutorialCompleted,
      tutorialReturnedToCabin: this.tutorialReturnedToCabin,
      tutorialProgress: {
        completedDays: [...this.tutorialProgress.completedDays],
        flags: { ...this.tutorialProgress.flags },
        lastRewardDay: this.tutorialProgress.lastRewardDay,
      },
      activeContractOrderId: this.activeContractOrderId,
      activeContractOrderIds: [...this.activeContractOrderIds],
      carriedParcels: this.carriedParcels.map((p) => ({ ...p })),
      nextOrderSequence: this.nextOrderSequence,
      deliveries: this.deliveries.map((d) => ({ ...d })),
      ingredients: { ...this.ingredients },
      seeds: { ...this.seeds },
      craftedPotions: { ...this.craftedPotions },
      shelfSlots: [...this.shelfSlots],
      packedBoxes: { ...this.packedBoxes },
      gardenBeds: this.gardenBeds.map((b) => ({ ...b })),
      cauldronIngredients: [...this.cauldronIngredients],
      discoveredIngredients: [...this.discoveredIngredients],
      discoveredRecipes: [...this.discoveredRecipes],
      packingBenchPotionId: this.packingBenchPotionId,
      packingBenchPotions: [...this.packingBenchPotions],
      cabinOilCharges: this.cabinOilCharges,
      carryingPurchasedOilBarrel: this.carryingPurchasedOilBarrel,
      dragonflyCare: { ...this.dragonflyCare },
      cabinFireState: {
        ...this.cabinFireState,
        harvestedStickIds: [...this.cabinFireState.harvestedStickIds],
      },
    };
  }

  private maturedBedsToastCount = 0;

  private getBaseMaxHealth(): number {
    return getMaxHealthForUpgrade(this.upgrades);
  }

  private getBaseMaxStamina(): number {
    return 100;
  }

  private syncEffectiveColdCaps(clampCurrent = true) {
    const hasCold = this.coldState.hasCold;
    this.maxHealth = getEffectiveColdMaxHealth(this.getBaseMaxHealth(), hasCold);
    this.maxStamina = getEffectiveColdMaxStamina(this.getBaseMaxStamina(), hasCold);
    if (clampCurrent) {
      this.health = Math.min(this.health, this.maxHealth);
      this.stamina = Math.min(this.stamina, this.maxStamina);
    }
  }

  private syncCabinFireVisuals() {
    this.world.syncWoodShed(this.cabinFireState.shedSticks);
    this.world.syncForestSticks(this.cabinFireState.harvestedStickIds);
    this.syncCauldronVisuals();
  }

  private resetForNewDay(advanceNightGrowth: boolean, preserveActiveContract = false) {
    this.outcome = 'none';
    this.activeStation = 'none';
    this.activeBedId = null;
    this.activeOrderBoardOrderId = null;
    this.activeOrderBoardSlotIndex = null;
    this.highlightedOrderBoardSlot = null;
    this.activeOrderBoardTarget = null;
    this.orderBoardFocusPhase = 'idle';
    this.orderBoardZoomProgress = 0;
    if (this.mirrorFocusPhase !== 'idle' && Math.abs(this.camera.fov - 70) > 0.01) {
      this.camera.fov = 70;
      this.camera.updateProjectionMatrix();
    }
    this.mirrorFocusPhase = 'idle';
    this.mirrorFocusProgress = 0;
    this.mirrorSpinOffset = 0;
    this.mirrorCrouchPreview = false;
    this.mirrorCrouchProgress = 0;
    this.mirrorWalkDistance = 0;
    this.mirrorWalkSpeed = 0;
    this.mirrorJumpY = 0;
    this.mirrorJumpVy = 0;
    this.mirrorJumpGrounded = true;
    this.protagonistJumpPrepTimer = 0;
    this.protagonistLandingImpact = 0;
    this.prevProtagonistGrounded = true;
    this.prevProtagonistAirVy = 0;
    this.activeDialogue = null;
    this.activeOverlay = 'none';
    this.activeGalleryPinId = null;
    this.activeInteractable = null;
    this.activePrompt = null;
    this.toastMessage = null;
    this.toastTimer = 0;
    this.snapCloseBackpack3D();
    this.cabinLampOn = true;
    this.cabinLampBrightness = 1;
    this.world.cabinDecor.resetMorningDefaults();
    syncCabinDoorCollider(this.cabinDoorCollider, 0);
    this.wearingRaincoat = false;
    this.wearingMushroomCoat = this.hasMushroomCoat && this.wearingMushroomCoat;
    this.persistRaincoatState();
    this.persistMushroomCoatState();
    this.syncBackpackContents();
    this.hourFloat = START_HOUR;
    this._fogInitialized = false;
    this.syncEffectiveColdCaps(false);
    this.health = this.maxHealth;
    this.stamina = this.maxStamina;
    this.cabinColdToastCooldown = 0;
    this.body.staminaExhausted = false;
    this.sprintBoostTimer = 0;
    this.coldImmunityTimer = 0;
    this.berrySpeedTimer = 0;
    this.berryRegenTimer = 0;
    this.berryJumpTimer = 0;
    this.waterZone = 'dry';
    this.submergedEye = false;
    this.berryCooldowns.clear();
    this.fruitTreeCooldowns.clear();
    this.world.resetNatureInteractables();
    this.pendingThunder = [];
    this.healAnimTimer = 0;
    this.wateringAnimTimer = 0;
    this.maxLanternOil = getMaxLanternOilForUpgrade(this.upgrades);
    this.maxPotions = getMaxPotionsForUpgrade(this.upgrades);
    this.maxIngredients = getMaxIngredientStockForUpgrade(this.upgrades);
    this.maxOilFlasks = getMaxOilFlasksForUpgrade(this.upgrades);
    this.lanternOil = this.maxLanternOil;
    this.lanternMode = 'off';
    this.emberAnnounced = false;
    this.playerLanternLight.intensity = 0;
    this.playerLanternLight.distance = 1.5;
    this.viewmodel.uniforms.uLanternIntensity.value = 0.08;
    this.oilFlasks = Math.min(this.maxOilFlasks, Math.max(2, this.oilFlasks));
    this.potionsCarried = Math.min(this.maxPotions, Math.max(1, this.potionsCarried));
    this.highlightedShelfSlot = null;
    this.activeShelfTarget = null;
    this.world.syncPotionShelf(this.shelfSlots, null);
    this.leftHandItem = 'none';
    this.equippedPotionId = null;
    this.equippedIngredientId = null;
    this.emptyFlasks = 0;
    this.dragonflyCare = resetWellBucketForNewDay(this.dragonflyCare);
    this.wellCrankAnimKind = 'none';
    this.wellCrankAnimTimer = 0;
    this.dragonflyPetAnimTimer = 0;
    this.dragonflyGroundRunBlend = 0;
    this.lastDragonflyStepDist = 0;
    this.dehydratedSprintToastCooldown = 0;
    this.bucketPourAnimTimer = 0;
    this.world.syncWaterWell(this.dragonflyCare.wellBucketState);
    this.polaroidViewfinderActive = false;
    this.polaroidEquipPhase = 'stored';
    this.polaroidRaiseProgress = 0;
    this.polaroidZoom = 1.0;
    this.polaroidFlashAlpha = 0;
    this.polaroidDevelopTimer = 0;
    this.polaroidReloadTimer = 0;
    this.viewmodel.setPolaroidFilmStatus(this.polaroidFilmRemaining, POLAROID_FILM_CAPACITY);
    this.studyPickupAnimTimer = 0;
    this.deskPickupCamTimer = 0;
    this.bestiaryBookPhase = 'closed';
    this.bestiaryBookOpenProgress = 0;
    this.bestiaryPendingCloseUnequip = false;
    this.bestiaryFlipProgress = 0;
    this.recipeBookPhase = 'closed';
    this.recipeBookOpenProgress = 0;
    this.recipeBookPendingCloseUnequip = false;
    this.recipeBookFlipProgress = 0;
    this.recipeBookPageBounds = null;
    this.camera.fov = 70;
    this.camera.updateProjectionMatrix();
    this.packingSealedFlashTimer = 0;
    this.syncCabinFireVisuals();
    this.syncRecipePoster();
    this.refreshBestiaryView();
    this.refreshRecipeBookView();
    this.syncPhotoGalleryBoard();
    this.world.syncPolaroidCameraDeskProp(!this.hasPolaroidCamera);
    this.world.syncStudyDeskKit(!this.hasBestiaryKit);
    this.world.syncRecipeBookDeskProp(!this.hasRecipeBook);
    this.syncPackingCrateVisual(false);
    this.world.oilLevelMesh.scale.y = Math.max(0.06, this.cabinOilCharges / MAX_CABIN_OIL_CHARGES);
    this.world.dragonflyOilBarrelGroup.visible = this.carryingPurchasedOilBarrel;
    this.activeParcelTownId = null;
    this.takeoffGraceTimer = 0;
    this.fragileBreakCooldown = 0;
    this.isBeingDragged = false;
    this.dragIntensity = 0;
    this.activeDragStruggle = 0;
    this.activeDragMonsterName = null;
    const prevDroppedParcel = this.droppedParcel;
    const prevStolenParcel = this.stolenParcel;
    this.droppedBoxTownId = null;
    this.droppedParcel = null;
    this.thiefStolenTownId = null;
    this.stolenParcel = null;
    this.traversalLeg = 'cabin';
    this.jumpscareTimer = 0;
    this.jumpscarePendingDeath = false;
    this.resetRoadGiantEncounter(!advanceNightGrowth);
    if (advanceNightGrowth) {
      this.hardNightTracker = createInitialHardNightTracker();
      this.skyTitleState = createInitialSkyTitleState();
      this.skyTitleMesh.visible = false;
      this.amanitaStaging = createInitialAmanitaStagingState();
    }
    this.audio.stopJumpscareScreamCry();
    this.world.droppedParcelGroup.visible = false;
    this.activeOrderBoardTarget = null;
    this.highlightedOrderBoardSlot = null;
    this.lastSleepCanceledOrderCount = 0;
    this.lastSleepRefundedPotionCount = 0;
    if (preserveActiveContract) {
      const legacyIds =
        this.activeContractOrderIds.length > 0
          ? this.activeContractOrderIds
          : this.activeContractOrderId
          ? [this.activeContractOrderId]
          : [];
      const rolled = createOrdersPreservingActiveContracts(
        this.day,
        this.completedDeliveriesCount,
        this.deliveries,
        legacyIds
      );
      this.activeContractOrderIds = rolled.activeContractOrderIds;
      this.activeContractOrderId = this.activeContractOrderIds[0] ?? null;
      const filled = ensureOrderBoardSlotsFilled(
        rolled.deliveries,
        Math.max(this.nextOrderSequence, rolled.nextOrderSequence),
        Math.random,
        this.day
      );
      this.deliveries = filled.deliveries;
      this.nextOrderSequence = filled.nextOrderSequence;
    } else if (advanceNightGrowth) {
      const undeliveredBeforeSleep = this.activeContractOrderIds
        .map((id) => this.deliveries.find((d) => d.id === id && !d.delivered) ?? null)
        .filter((d): d is DeliveryOrder => d !== null)
        .map((d) => ({ ...d }));
      const canceled = cancelUndeliveredOrdersOnSleep({
        day: this.day,
        completedDeliveriesCount: this.completedDeliveriesCount,
        nextOrderSequence: this.nextOrderSequence,
        previousDeliveries: this.deliveries,
        activeContractOrderIds: this.activeContractOrderIds,
        carriedParcels: this.carriedParcels,
        craftedPotions: this.craftedPotions,
        packingBenchPotions: this.packingBenchPotions,
        droppedParcel: prevDroppedParcel,
        stolenParcel: prevStolenParcel,
      });
      this.deliveries = canceled.deliveries;
      this.activeContractOrderIds = canceled.activeContractOrderIds;
      this.activeContractOrderId = canceled.activeContractOrderId;
      this.carriedParcels = canceled.carriedParcels;
      this.packedBoxes = canceled.packedBoxes;
      this.craftedPotions = canceled.craftedPotions;
      this.packingBenchPotions = canceled.packingBenchPotions;
      this.packingBenchPotionId = null;
      this.nextOrderSequence = canceled.nextOrderSequence;
      this.lastSleepCanceledOrderCount = canceled.canceledOrderCount;
      this.lastSleepRefundedPotionCount = canceled.refundedPotionCount;
      if (undeliveredBeforeSleep.length > 0) {
        for (const failedOrd of undeliveredBeforeSleep) {
          this.townReputation = adjustTownReputation(
            this.townReputation,
            failedOrd.townId,
            REP_FAILED_ORDER
          ).next;
        }
        this.syncTownCrystalsVisual();
        this.triggerOrderStampCutscene('failed', undeliveredBeforeSleep, 'sleep', true);
      }
      this.syncPackingCrateVisual(false);
    } else {
      this.activeContractOrderIds = [];
      this.activeContractOrderId = null;
      this.carriedParcels = [];
      this.packedBoxes = createEmptyPackedBoxes();
      this.deliveries = createOrdersForDay(this.day, this.completedDeliveriesCount + 1);
      this.nextOrderSequence =
        Math.max(4, this.deliveries.reduce((m, d) => Math.max(m, d.orderNumber), 0) + 1);
    }
    if (advanceNightGrowth && this.packingBenchPotions.length > 0 && !this.getPackingBenchMatchingOrder()) {
      for (const pid of this.packingBenchPotions) {
        this.craftedPotions[pid] += 1;
      }
      this.packingBenchPotions = [];
      this.packingBenchPotionId = null;
      this.syncPackingCrateVisual(false);
    }
    this.syncOrderBoardVisual();
    this.world.shortcutMarkersGroup.visible = this.upgrades.mapShortcutsUnlocked;
    this.syncActiveParcelVisual();
    this.syncBackpackContents();
    this.weatherState = advanceNightGrowth
      ? resetWeatherForNewDay(this.weatherState)
      : createInitialWeatherState();
    this.pendingThunder = [];
    this.lightningTimer = 0;
    this.activeLightningFlash = 0;
    this.lightningKind = 'distant';
    this.rainGeo.setDrawRange(0, 0);
    this.snowGeo.setDrawRange(0, 0);
    this.boltGeo.setDrawRange(0, 0);
    this.rainLines.visible = false;
    this.snowPoints.visible = false;
    this.boltLines.visible = false;
    this.soakedIntensity = 0;
    this.raincoatReminderCooldown = 0;
    this.sprintStartleCooldown = 0;
    this.nightCreatureAudioCooldown = 8.0;
    this.crouchToggled = false;
    this.ctrlHeldToCrouch = false;
    this.ctrlConsumedUntoggle = false;
    this.crouchProgress = 0;
    this.animalStealthHintText = null;
    this.animalStealthHintTimer = 0;
    this.polaroidFilmHintText = null;
    this.polaroidFilmHintTimer = 0;
    this.audio.updateRainAudio(0, false, false);

    this.maturedBedsToastCount = 0;
    if (advanceNightGrowth) {
      this.dayDeliveriesCount = 0;
      for (const bed of this.gardenBeds) {
        if (advanceGardenBedNight(bed)) {
          this.maturedBedsToastCount += 1;
        }
      }
      regenerateEmptySignatureGardenBeds(this.gardenBeds);
    }
    this.syncAllGardenVisuals();

    this.world.wildPlants.forEach((wp) => {
      wp.harvested = false;
      wp.group.visible = true;
    });

    this.syncDeliveryVisuals();
    syncTownVillagerOrders(this.world.townResidents, this.deliveries);
    this.world.critters.forEach((c) => {
      c.cooldown = 0;
      c.captured = false;
      c.scaredTimer = 0;
      c.soundCooldown = 0;
      c.group.visible = true;
    });
    // [Morcegos Noturnos] Reseta morcegos espalhados nas clareiras da floresta
    this.world.resetWorldBats();
    this.world.syncTownSignsLanguage(this.settings.language);
    this.world.signposts.forEach((sp) => {
      sp.revealProgress = 0;
      sp.refreshSign(sp.inFogZone, 0, 0, this.settings.language);
    });
    this.encounterPlan = generateRouteEncounterPlan(
      this.completedDeliveriesCount + 1,
      Math.random,
      DIFFICULTY_PROFILES[this.settings.difficulty].monsterEncounterAggro,
      { day: this.day, direction: 'outbound', tutorialCompleted: this.tutorialCompleted }
    );
    this.offRoadEncounterPlan = generateOffRoadEncounterPlan(
      this.completedDeliveriesCount + 1,
      Math.random,
      DIFFICULTY_PROFILES[this.settings.difficulty].monsterEncounterAggro,
      { day: this.day, direction: 'outbound', tutorialCompleted: this.tutorialCompleted }
    );
    this.offRoadTravelDist = 0;
    this.hasMonsterTrackPos = false;
    this.activeEncounter = null;
    this.world.monsters.forEach((m) => {
      m.sim.x = m.sim.homeX;
      m.sim.z = m.sim.homeZ;
      m.sim.state = 'idle';
      m.sim.cooldown = 0;
      m.sim.stillTimer = 0;
      m.sim.stealProgress = 0;
      m.sim.stareTimer = 0;
      m.sim.headTilt = 0;
      m.sim.pullTimer = 0;
      m.sim.struggleProgress = 0;
      m.sim.reactionGraceTimer = 0;
      m.sim.fleeGraceTimer = 0;
      m.sim.activeTimer = 0;
      m.sim.dissolveTimer = 0;
      m.sim.hangHeight = m.sim.archetype === 'vine_hanged' ? 3.8 : 0;
      m.group.scale.setScalar(1);
      m.group.visible = false;
    });

    this.placeBodyBesideBed();
    this.dragonflyBankAngle = 0;
    this.activeMountKind = 'none';
    this.dragonflyParkBaseY = this.world.dragonflyRestPos.y;
    this.world.dragonflyGroup.visible = true;
    this.world.dragonflyGroup.scale.setScalar(1);
    this.world.dragonflyGroup.position.copy(this.world.dragonflyRestPos);
    this.world.dragonflyGroup.rotation.order = 'YXZ';
    this.world.dragonflyGroup.rotation.set(0, 0, 0);
    this.setDragonflyInteractablePos(
      this.world.dragonflyRestPos.x,
      this.world.dragonflyRestPos.y,
      this.world.dragonflyRestPos.z
    );
    this.giantFrogParkBaseY = this.world.giantFrogRestPos.y;
    this.world.giantFrog.group.position.copy(this.world.giantFrogRestPos);
    this.world.giantFrog.group.rotation.set(0, -0.55, 0);
    this.world.giantFrog.applyPose(computeGiantFrogAnimPose(0, 0, 0, false, false, 0));
    this.setGiantFrogInteractablePos(
      this.world.giantFrogRestPos.x,
      this.world.giantFrogRestPos.y + 0.85,
      this.world.giantFrogRestPos.z
    );
    this.world.setCoopWorldActive(isCoopWorldModeActive(this.coopStatus.phase));
    this.syncCoopBunkColliders(isCoopWorldModeActive(this.coopStatus.phase));
    this.relocateCampfiresForNight();
    this.prevNightPeriodForCampfires = isNightPeriod(this.hourFloat);
    this.audio.resetDayAmbienceState();
    this.updateAtmosphere(0.016);
  }

  private syncCampfireWorldPositions() {
    this.campfirePositions = this.world.syncCampfireLocations(this.activeCampfireIndices);
    for (let i = 0; i < this.campfireColliders.length; i++) {
      const pos = this.campfirePositions[i];
      const col = this.campfireColliders[i];
      if (!pos || !col) continue;
      col.minX = pos.x - 0.85;
      col.maxX = pos.x + 0.85;
      col.minZ = pos.z - 0.85;
      col.maxZ = pos.z + 0.85;
      col.maxY = pos.y + 1.35;
    }
  }

  private relocateCampfiresForNight() {
    this.activeCampfireIndices = pickCampfireIndicesForNight(this.activeCampfireIndices);
    this.nearCampfireWarmth = false;
    this.syncCampfireWorldPositions();
  }

  private getVisibleOrderForBoardSlot(slotIndex: number): DeliveryOrder | null {
    const slots = getOrderBoardVisibleSlots(this.deliveries, isNightPeriod(this.hourFloat));
    return slots[slotIndex] ?? null;
  }

  private syncOrderBoardVisual() {
    const isNight = isNightPeriod(this.hourFloat);
    this.lastSyncedBoardNight = isNight;
    this.world.syncOrderBoard(
      this.deliveries,
      this.activeContractOrderIds,
      isNight,
      this.highlightedOrderBoardSlot,
      this.settings.language
    );
  }

  private openOrderBoardSlip(slotIndex: number) {
    if (
      this.mode !== 'playing' ||
      this.body.isMounted ||
      this.wakeCutscene.active ||
      this.backpackPhase !== 'closed' ||
      this.activeStation !== 'none' ||
      this.orderBoardFocusPhase !== 'idle' ||
      this.mirrorFocusPhase !== 'idle' ||
      this.activeDialogue !== null ||
      this.activeOverlay !== 'none'
    ) {
      return;
    }
    const order = this.getVisibleOrderForBoardSlot(slotIndex);
    if (!order) return;

    this.orderBoardBaseCamPos.copy(this.camera.position);
    this.orderBoardBaseCamQuat.copy(this.camera.quaternion);

    if (
      !this.world.getOrderBoardSlipWorldPose(slotIndex, this._slipWorldPos, this._slipWorldQuat)
    ) {
      return;
    }
    this._slipNormal.set(0, 0, 1).applyQuaternion(this._slipWorldQuat).normalize();
    const aspect = Math.max(0.5, this.camera.aspect || 1.77);
    const zoomDist = aspect < 1.0 ? 0.92 : 0.72;
    this.orderBoardTargetCamPos
      .copy(this._slipWorldPos)
      .addScaledVector(this._slipNormal, zoomDist);
    this._slipLookMat.lookAt(this.orderBoardTargetCamPos, this._slipWorldPos, this._camUp);
    this.orderBoardTargetCamQuat.setFromRotationMatrix(this._slipLookMat);

    this.keysHeld.clear();
    this.isDraggingLook = false;
    this.pendingYawDelta = 0;
    this.pendingPitchDelta = 0;
    this.activePrompt = null;
    this.highlightedOrderBoardSlot = null;
    this.activeOrderBoardTarget = null;
    this.syncOrderBoardVisual();
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }

    this.activeStation = 'order_board';
    this.activeOrderBoardOrderId = order.id;
    this.activeOrderBoardSlotIndex = slotIndex;
    this.orderBoardFocusPhase = 'zooming_in';
    this.orderBoardZoomProgress = 0;
    this.audio.playParchmentScroll(true, false);
    this.emitHud();
  }

  public closeStationModal() {
    const wasOrderBoard = this.activeStation === 'order_board';
    this.activeStation = 'none';
    this.activeBedId = null;
    this.keysHeld.clear();
    if (wasOrderBoard) {
      this.audio.playParchmentScroll(false, false);
      if (this.orderBoardZoomProgress > 0.001) {
        this.orderBoardFocusPhase = 'zooming_out';
      } else {
        this.orderBoardFocusPhase = 'idle';
        this.activeOrderBoardOrderId = null;
        this.activeOrderBoardSlotIndex = null;
      }
      this.emitHud();
      return;
    }
    this.emitHud();
  }

  public closeDialogueModal() {
    this.activeDialogue = null;
    this.keysHeld.clear();
    this.emitHud();
  }

  public toggleOverlay(overlay: 'list' | 'map' | 'backpack') {
    if (
      this.mode !== 'playing' ||
      this.wakeCutscene.active ||
      this.studyPickupAnimTimer > 0 ||
      this.activeStation !== 'none' ||
      this.activeDialogue !== null ||
      this.mirrorFocusPhase !== 'idle'
    )
      return;
    if (overlay === 'backpack') {
      this.toggleBackpack3D();
      return;
    }
    if (this.backpackPhase !== 'closed') {
      this.snapCloseBackpack3D();
    }
    if (this.bestiaryBookPhase !== 'closed') {
      this.resetBestiaryBookState();
    }
    if (this.recipeBookPhase !== 'closed') {
      this.resetRecipeBookState();
    }
    if (this.activeOverlay === overlay) {
      this.closeOverlay();
      return;
    }
    this.activeOverlay = overlay;
    this.keysHeld.clear();
    this.isDraggingLook = false;
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
    if (overlay === 'list') {
      this.audio.playParchmentScroll(true, false);
    } else {
      this.audio.playTone(320, 0.06, 'triangle', 0.05);
    }
    this.emitHud();
  }

  public closeOverlay(playScrollSound = true) {
    const wasParchment = this.activeOverlay === 'list';
    this.activeOverlay = 'none';
    this.keysHeld.clear();
    if (wasParchment && playScrollSound) {
      this.audio.playParchmentScroll(false, false);
    }
    this.emitHud();
  }

  private isBackpackInteractiveOrAnimating(): boolean {
    return this.backpackPhase !== 'closed';
  }

  private isPointInsideHorizontalCollider(x: number, z: number, testY: number): boolean {
    for (const col of this.colliders) {
      const minY = col.minY ?? -10;
      if (testY > col.maxY || testY + 0.35 < minY) continue;
      if (x >= col.minX - 0.32 && x <= col.maxX + 0.32 && z >= col.minZ - 0.32 && z <= col.maxZ + 0.32) {
        return true;
      }
    }
    return false;
  }

  private raycastGroundSurfaceY(x: number, z: number): number | null {
    const approxFloor = floorHeightAt(x, z);
    const originY = Math.max(this.body.y, approxFloor) + 2.2;
    this._groundRayOrigin.set(x, originY, z);
    this.groundRaycaster.set(this._groundRayOrigin, this._downDir);
    this.groundRaycaster.near = 0;
    this.groundRaycaster.far = 6.5;
    const hits = this.groundRaycaster.intersectObjects(this.world.groundSurfaceTargets, false);
    if (hits.length === 0) return null;
    const hitY = hits[0].point.y;
    return Number.isFinite(hitY) ? hitY : null;
  }

  private computeBackpackRestPlacement() {
    const baseYaw = this.body.yaw;
    const candidateOffsets: Array<{ dist: number; yawOff: number }> = [
      { dist: 0.96, yawOff: 0 },
      { dist: 0.78, yawOff: 0 },
      { dist: 0.94, yawOff: 0.42 },
      { dist: 0.94, yawOff: -0.42 },
      { dist: 0.72, yawOff: 0.65 },
      { dist: 0.72, yawOff: -0.65 },
    ];
    let chosenX = this.body.x - Math.sin(baseYaw) * 0.84;
    let chosenZ = this.body.z - Math.cos(baseYaw) * 0.84;
    let chosenYaw = baseYaw;
    for (const c of candidateOffsets) {
      const yaw = baseYaw + c.yawOff;
      const tx = this.body.x - Math.sin(yaw) * c.dist;
      const tz = this.body.z - Math.cos(yaw) * c.dist;
      if (!this.isPointInsideHorizontalCollider(tx, tz, this.body.y + 0.12)) {
        chosenX = tx;
        chosenZ = tz;
        chosenYaw = yaw;
        break;
      }
    }

    this.world.root.updateMatrixWorld(true);
    const sampleOffsets = getBackpackBaseSampleOffsets(chosenYaw);
    const sampledYs: number[] = [];
    for (const off of sampleOffsets) {
      const hitY = this.raycastGroundSurfaceY(chosenX + off.dx, chosenZ + off.dz);
      if (hitY !== null) {
        sampledYs.push(hitY);
      }
    }

    const fallbackFloorY = floorHeightAt(chosenX, chosenZ);
    const surfaceY = resolveBackpackSurfaceY(sampledYs, fallbackFloorY);
    this.backpackRestPos.set(chosenX, surfaceY, chosenZ);
    this.backpackYaw = chosenYaw;
  }

  private syncBackpackContents() {
    const entries = this.backpackRig.syncInventory(
      {
        craftedPotions: this.craftedPotions,
        healingPotions: this.potionsCarried,
        emptyFlasks: this.emptyFlasks,
        ingredients: this.ingredients,
        polaroidFilmCartridges: this.consumables.polaroidFilmCartridges,
        hasWateringCan: this.hasWateringCan,
        hasBestiaryKit: this.hasBestiaryKit,
        hasRaincoat: this.hasRaincoat,
        wearingRaincoat: this.wearingRaincoat,
        hasMushroomCoat: this.hasMushroomCoat,
        wearingMushroomCoat: this.wearingMushroomCoat,
      },
      this.settings.language
    );
    this.backpackEntries = entries;
    this.backpackEmpty = entries.length === 0;
    if (this.backpackHoveredEntry) {
      this.backpackHoveredEntry =
        entries.find((e) => e.key === this.backpackHoveredEntry?.key) ?? null;
    }
  }

  public toggleBackpack3D() {
    if (
      this.mode !== 'playing' ||
      this.wakeCutscene.active ||
      this.studyPickupAnimTimer > 0 ||
      this.activeStation !== 'none' ||
      this.activeDialogue !== null ||
      this.mirrorFocusPhase !== 'idle'
    )
      return;
    if (this.backpackPhase === 'opening' || this.backpackPhase === 'open') {
      this.closeBackpack3D();
      return;
    }
    this.openBackpack3D();
  }

  public openBackpack3D() {
    if (
      this.mode !== 'playing' ||
      this.activeStation !== 'none' ||
      this.activeDialogue !== null ||
      this.mirrorFocusPhase !== 'idle' ||
      this.isBeingDragged
    ) {
      return;
    }
    if (this.body.isMounted) {
      this.audio.playHurt();
      this.showToast(
        this.t(
          'Pouse e desça da libélula para abrir a mochila [1].',
          'Land and dismount the dragonfly to open your backpack [1].'
        )
      );
      return;
    }
    if (!this.body.grounded) {
      this.audio.playHurt();
      this.showToast(
        this.t(
          'Apoie os pés no chão para abrir a mochila [1].',
          'Stand on solid ground to open your backpack [1].'
        )
      );
      return;
    }

    this.activeOverlay = 'none';
    if (this.bestiaryBookPhase !== 'closed') {
      this.resetBestiaryBookState();
    }
    if (this.recipeBookPhase !== 'closed') {
      this.resetRecipeBookState();
    }
    this.keysHeld.clear();
    this.isDraggingLook = false;
    this.pendingYawDelta = 0;
    this.pendingPitchDelta = 0;
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }

    if (this.backpackPhase === 'closed') {
      this.backpackBasePitch = this.body.pitch;
      this.backpackAnimProgress = 0;
      this.computeBackpackRestPlacement();
    }
    this.syncBackpackContents();
    this.backpackHoveredEntry = null;
    this.backpackSelectionMode = 'pointer';
    this.backpackPhase = 'opening';
    this.renderer.domElement.style.cursor = 'default';
    this.audio.playBackpackOpen();
    this.emitHud();
  }

  public closeBackpack3D() {
    if (this.backpackPhase === 'closed' || this.backpackPhase === 'closing') return;
    this.backpackPhase = 'closing';
    this.backpackHoveredEntry = null;
    this.renderer.domElement.style.cursor = '';
    this.audio.playBackpackClose();
    this.emitHud();
  }

  private snapCloseBackpack3D() {
    if (this.backpackPhase === 'closed') return;
    this.backpackPhase = 'closed';
    this.backpackAnimProgress = 0;
    this.backpackHoveredEntry = null;
    this.backpackRig.root.visible = false;
    this.renderer.domElement.style.cursor = '';
  }

  private updateBackpackHover() {
    if (this.backpackPhase !== 'open' || this.backpackRig.hitTargets.length === 0) {
      if (this.backpackHoveredEntry !== null) {
        this.backpackHoveredEntry = null;
        this.renderer.domElement.style.cursor = 'default';
        this.emitHud();
      }
      return;
    }
    this.raycaster.setFromCamera(this.backpackMouseNdc, this.camera);
    this.raycaster.far = 4.0;
    const hits = this.raycaster.intersectObjects(this.backpackRig.hitTargets, false);
    const nextEntry = hits.length > 0 ? this.backpackRig.getEntryByObject(hits[0].object) : null;
    if (nextEntry?.key !== this.backpackHoveredEntry?.key) {
      this.backpackHoveredEntry = nextEntry;
      this.renderer.domElement.style.cursor = nextEntry ? 'pointer' : 'default';
      if (nextEntry) {
        this.audio.playBackpackHover();
      }
      this.emitHud();
    }
  }

  private moveBackpackKeyboardSelection(dx: number, dz: number, stepLinear = 0) {
    if (this.backpackPhase !== 'open' || this.backpackEntries.length === 0) return;
    const total = this.backpackEntries.length;
    const layout = computeBackpackSlotLayout(total);
    this.backpackSelectionMode = 'keyboard';

    const currentIdx = this.backpackHoveredEntry
      ? this.backpackEntries.findIndex((e) => e.key === this.backpackHoveredEntry?.key)
      : -1;

    let nextIdx = 0;
    if (currentIdx === -1) {
      nextIdx = stepLinear < 0 ? total - 1 : 0;
    } else if (stepLinear !== 0) {
      nextIdx = (currentIdx + stepLinear + total) % total;
    } else if (dx !== 0) {
      nextIdx = (currentIdx + dx + total) % total;
    } else if (dz !== 0) {
      const cur = layout[currentIdx];
      const maxRow = layout[layout.length - 1]?.row ?? 0;
      const targetRow = (cur.row + dz + (maxRow + 1)) % (maxRow + 1);
      let bestIdx = currentIdx;
      let bestDist = Number.POSITIVE_INFINITY;
      for (const c of layout) {
        if (c.row !== targetRow) continue;
        const dist = Math.abs(c.x - cur.x);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = c.index;
        }
      }
      nextIdx = bestIdx;
    }

    const nextEntry = this.backpackEntries[nextIdx] ?? null;
    if (nextEntry?.key !== this.backpackHoveredEntry?.key) {
      this.backpackHoveredEntry = nextEntry;
      if (nextEntry) {
        this.audio.playBackpackHover();
      }
      this.emitHud();
    }
  }

  private handleBackpackClickSelection() {
    if (this.backpackPhase !== 'open' || !this.backpackHoveredEntry) return;
    const entry = this.backpackHoveredEntry;
    if (entry.kind === 'healing_potion') {
      this.useHealingPotion();
    } else if (entry.kind === 'potion' && entry.potionId) {
      this.equipPotionInHand(entry.potionId);
    } else if (entry.kind === 'ingredient' && entry.ingredientId) {
      this.equipIngredientInHand(entry.ingredientId);
    } else if (entry.kind === 'empty_flask') {
      this.equipEmptyFlaskInHand();
    } else if (entry.kind === 'raincoat') {
      this.equipRaincoatFromInventory();
    } else if (entry.kind === 'mushroom_coat') {
      this.equipMushroomCoatFromInventory();
    } else if (entry.kind === 'watering_can') {
      if (this.hasWateringCan) {
        this.leftHandItem = 'watering_can';
        this.equippedPotionId = null;
        this.equippedIngredientId = null;
        this.wateringAnimTimer = 0;
        this.resetBestiaryBookState();
        this.resetRecipeBookState();
        this.audio.playTone(390, 0.07, 'triangle', 0.055);
      }
    } else if (entry.kind === 'bestiary') {
      if (this.hasBestiaryKit) {
        this.equipBestiaryInHand();
      }
    } else if (entry.kind === 'polaroid_film') {
      this.equipPolaroidFilmInHand();
    }
    this.closeBackpack3D();
  }

  private isDay2LanternTutorialStepActive(): boolean {
    return (
      this.day === 2 &&
      !this.tutorialProgress.completedDays.includes(2) &&
      this.getDeliveredTodayCountForCurrentDay() > 0 &&
      this.upgrades.lanternLevel < 1
    );
  }

  public buyShopOffer(shopId: ShopId, offerId: string) {
    if (this.isDay2LanternTutorialStepActive()) {
      if (offerId === 'lantern_capacity' && this.barkCoins < 120) {
        this.barkCoins = 120;
      } else if (offerId !== 'lantern_capacity') {
        const offer = SHOP_CATALOG[shopId]?.offers.find((o) => o.id === offerId);
        const offerCost = offer ? getOfferCost(offer, this.upgrades) : 0;
        if (offer && this.barkCoins >= offerCost && this.barkCoins - offerCost < 120) {
          this.audio.playHurt();
          this.showToast(
            this.t(
              'Reserve 120 moedas para comprar a 1ª melhoria do Lampião no Ateliê de Lanternas!',
              'Keep at least 120 coins to buy the 1st Lantern upgrade at the Lantern Atelier!'
            )
          );
          this.emitHud();
          return;
        }
      }
    }
    const res = purchaseShopOffer(
      shopId,
      offerId,
      this.barkCoins,
      this.upgrades,
      this.consumables,
      {
        oilFlasks: this.oilFlasks,
        maxOilFlasks: this.maxOilFlasks,
        ingredientsCount: this.getTotalIngredients(),
        maxIngredients: this.maxIngredients,
        carryingPurchasedOilBarrel: this.carryingPurchasedOilBarrel,
      },
      this.settings.language
    );
    if (!res.ok) {
      this.audio.playHurt();
      this.showToast(res.message);
      this.emitHud();
      return;
    }

    this.barkCoins = res.barkCoins;
    this.sendCoopEconomySync('shop');
    this.tutorialProgress.flags.visitedTownShop = true;
    this.upgrades = res.upgrades;
    this.polaroidZoom = clampCameraZoom(
      this.polaroidZoom,
      this.upgrades.cameraLensLevel,
      this.upgrades.cameraWideAngleLevel
    );
    this.consumables = res.consumables;
    this.syncEffectiveColdCaps(true);
    if (res.healthGain > 0) {
      this.health = Math.min(this.maxHealth, this.health + res.healthGain);
    }
    this.maxLanternOil = getMaxLanternOilForUpgrade(this.upgrades);
    this.maxPotions = getMaxPotionsForUpgrade(this.upgrades);
    this.maxIngredients = getMaxIngredientStockForUpgrade(this.upgrades);
    this.maxOilFlasks = getMaxOilFlasksForUpgrade(this.upgrades);
    this.oilFlasks = Math.min(this.maxOilFlasks, this.oilFlasks + res.oilFlasksGain);
    if (res.immediateOilFill > 0) {
      this.lanternOil = Math.min(this.maxLanternOil, this.lanternOil + res.immediateOilFill);
      this.emberAnnounced = false;
    }
    if (res.ingredientGain) {
      this.addIngredientClamped(res.ingredientGain.id, res.ingredientGain.amount);
    }
    if (res.purchasedOilBarrel) {
      this.carryingPurchasedOilBarrel = true;
      this.world.dragonflyOilBarrelGroup.visible = true;
    }
    this.world.shortcutMarkersGroup.visible = this.upgrades.mapShortcutsUnlocked;
    const shopTownId = SHOP_CATALOG[shopId]?.townId;
    if (shopTownId) {
      this.townReputation = adjustTownReputation(
        this.townReputation,
        shopTownId,
        REP_SHOP_PURCHASE
      ).next;
      this.syncTownCrystalsVisual();
    }
    this.syncActiveParcelVisual();
    this.syncBackpackContents();
    if (res.purchasedOilBarrel || res.ingredientGain || res.oilFlasksGain > 0 || offerId === 'polaroid_film') {
      this.audio.playItemCollect(res.purchasedOilBarrel ? 'parcel' : offerId === 'polaroid_film' ? 'tool' : 'herb');
    } else {
      this.audio.playDelivery();
    }
    this.notifyProgressChanged(false);
    this.emitHud();
  }

  private getTotalIngredients(): number {
    return (Object.values(this.ingredients) as number[]).reduce((a, b) => a + b, 0);
  }

  private syncRecipePoster() {
    this.world.updateRecipePoster(
      this.discoveredIngredients,
      this.discoveredRecipes,
      this.settings.language
    );
  }

  private markIngredientDiscovered(id: IngredientId): boolean {
    const isNew = !this.discoveredIngredients.has(id);
    if (isNew) {
      this.discoveredIngredients.add(id);
      this.syncRecipePoster();
      this.prewarmBookCaches();
    }
    this.recordAchievementUpdate((s) => {
      if (s.discoveredIngredients.includes(id)) return false;
      s.discoveredIngredients.push(id);
      return true;
    });
    return isNew;
  }

  private markRecipeDiscovered(recipeId?: RecipeId): boolean {
    if (!recipeId) return false;
    const isNew = !this.discoveredRecipes.has(recipeId);
    if (isNew) {
      this.discoveredRecipes.add(recipeId);
      this.syncRecipePoster();
      this.prewarmBookCaches();
    }
    this.recordAchievementUpdate((s) => {
      if (s.discoveredRecipes.includes(recipeId)) return false;
      s.discoveredRecipes.push(recipeId);
      return true;
    });
    return isNew;
  }

  private addIngredientClamped(id: IngredientId, amount: number): number {
    const room = Math.max(0, this.maxIngredients - this.getTotalIngredients());
    const added = Math.min(room, amount);
    if (added > 0) {
      this.ingredients[id] += added;
      this.markIngredientDiscovered(id);
    }
    return added;
  }

  private addOilFlasksClamped(amount: number): number {
    const room = Math.max(0, this.maxOilFlasks - this.oilFlasks);
    const added = Math.min(room, amount);
    if (added > 0) {
      this.oilFlasks += added;
    }
    return added;
  }

  private isOnSafeShortcut(): boolean {
    if (!this.upgrades.mapShortcutsUnlocked) return false;
    return SHORTCUT_TRAIL_POINTS.some(
      ([sx, sz]) => Math.hypot(this.body.x - sx, this.body.z - sz) < 22
    );
  }

  private getOrderSpotId(order: DeliveryOrder): string {
    return order.houseId ?? getDeliverySpotById(order.townId).spotId;
  }

  private getHandParcel(): CarriedParcel | null {
    return this.carriedParcels.find((p) => p.slot === 'hand') ?? this.carriedParcels[0] ?? null;
  }

  private getRackParcel(): CarriedParcel | null {
    return this.carriedParcels.find((p) => p.slot === 'rack') ?? null;
  }

  private getRackParcels(): CarriedParcel[] {
    return this.carriedParcels.filter((p) => p.slot === 'rack');
  }

  private getOrderForDeliveryInteractable(interactableId: string): DeliveryOrder | undefined {
    const spotId = interactableId.replace(/^delivery-/, '');
    const candidates = this.deliveries.filter(
      (d) =>
        !d.delivered &&
        this.activeContractOrderIds.includes(d.id) &&
        this.getOrderSpotId(d) === spotId
    );
    if (candidates.length === 0) return undefined;
    const handParcel = this.getHandParcel();
    if (handParcel) {
      const handMatch = candidates.find((d) => d.id === handParcel.orderId);
      if (handMatch) return handMatch;
    }
    for (const rackParcel of this.getRackParcels()) {
      const rackMatch = candidates.find((d) => d.id === rackParcel.orderId);
      if (rackMatch) return rackMatch;
    }
    return candidates[0];
  }

  private syncDerivedParcelState() {
    this.activeContractOrderIds = this.activeContractOrderIds.filter((id) =>
      this.deliveries.some((d) => d.id === id && !d.delivered)
    );
    this.activeContractOrderId = this.activeContractOrderIds[0] ?? null;
    if (this.carriedParcels.length > 0) {
      const handIdx = this.carriedParcels.findIndex((p) => p.slot === 'hand');
      const resolvedHandIdx = handIdx >= 0 ? handIdx : 0;
      const handItem: CarriedParcel = {
        ...this.carriedParcels[resolvedHandIdx],
        slot: 'hand',
      };
      const rackItems: CarriedParcel[] = this.carriedParcels
        .filter((_, idx) => idx !== resolvedHandIdx)
        .map((p) => ({ ...p, slot: 'rack' as const }));
      this.carriedParcels = [handItem, ...rackItems];
    }
    this.packedBoxes = derivePackedBoxesFromParcels(this.carriedParcels);
    const hand = this.getHandParcel();
    this.activeParcelTownId = hand ? hand.townId : null;
    if (!hand && this.leftHandItem === 'parcel_box') {
      this.leftHandItem = 'none';
    }
  }

  private syncDeliveryVisuals() {
    this.world.deliveryVisuals.forEach((vis, spotId) => {
      const hasActive = this.deliveries.some(
        (d) =>
          !d.delivered &&
          this.activeContractOrderIds.includes(d.id) &&
          this.getOrderSpotId(d) === spotId
      );
      vis.beacon.visible = hasActive;
      vis.parcel.visible = false;
      vis.parcel.scale.setScalar(1);
    });
  }

  private getPackedTownIds(): TownId[] {
    return (['mushroom_skylight', 'mirror_bridge', 'willow_root'] as TownId[]).filter(
      (tid) => this.packedBoxes[tid] > 0
    );
  }

  public isCarryingBox(): boolean {
    return this.leftHandItem === 'parcel_box' && this.getHandParcel() !== null;
  }

  public isHoldingPotion(): boolean {
    return (
      this.leftHandItem === 'potion' &&
      this.equippedPotionId !== null &&
      this.craftedPotions[this.equippedPotionId] > 0
    );
  }

  public isHoldingEmptyFlask(): boolean {
    return this.leftHandItem === 'empty_flask';
  }

  public isHoldingIngredient(): boolean {
    return (
      this.leftHandItem === 'ingredient' &&
      this.equippedIngredientId !== null &&
      this.ingredients[this.equippedIngredientId] > 0
    );
  }

  public isHoldingWateringCan(): boolean {
    return this.hasWateringCan && this.leftHandItem === 'watering_can';
  }

  public isHoldingWaterBucket(): boolean {
    return this.leftHandItem === 'water_bucket' && isHoldingWellBucket(this.dragonflyCare);
  }

  private blockIfCarryingWellBucket(): boolean {
    if (!this.isHoldingWaterBucket()) return false;
    this.audio.playHurt();
    this.showToast(
      this.t(
        'Devolva o balde ao poço ao lado da cabana primeiro!',
        'Place the bucket back on the well beside the cabin first!'
      )
    );
    return true;
  }

  public isHoldingPolaroidFilm(): boolean {
    return this.leftHandItem === 'polaroid_film' && this.consumables.polaroidFilmCartridges > 0;
  }

  private showPolaroidFilmHintOnce(): boolean {
    if (this.polaroidFilmHintShown) return false;
    this.polaroidFilmHintShown = true;
    this.polaroidFilmHintTimer = 8.0;
    this.polaroidFilmHintText = this.t(
      'Dica: pegue o Filme Polaroid na mão pelo inventário e aperte [X] para inseri-lo na câmera.',
      'Tip: take Polaroid Film into your hand from the inventory and press [X] to insert it into the camera.'
    );
    this.notifyProgressChanged(false);
    this.emitHud();
    return true;
  }

  public equipPolaroidFilmInHand() {
    if (this.blockIfCarryingWellBucket()) return;
    if (this.consumables.polaroidFilmCartridges <= 0) {
      this.audio.playHurt();
      this.showToast(
        this.t(
          'Sem Filmes Polaroid na mochila. Compre na Banca de Mapas & Lentes.',
          'No Polaroid Film in your backpack. Buy some at the Maps & Lenses Stall.'
        )
      );
      return;
    }
    if (this.polaroidViewfinderActive || this.polaroidEquipPhase !== 'stored') {
      this.closePolaroidViewfinder(false, true);
    }
    this.leftHandItem = 'polaroid_film';
    this.equippedPotionId = null;
    this.equippedIngredientId = null;
    this.wateringAnimTimer = 0;
    this.resetBestiaryBookState();
    this.resetRecipeBookState();
    this.activeOverlay = 'none';
    this.keysHeld.clear();
    this.audio.playItemCollect('tool');
    const shownFirstTime = this.showPolaroidFilmHintOnce();
    if (!shownFirstTime) {
      this.showToast(
        this.t(
          'Filme Polaroid em mãos: [X] para inserir na câmera · [Clique / E] na estante para guardar.',
          'Holding Polaroid Film: [X] to load camera · [Click / E] at shelf to store.'
        )
      );
    }
    this.emitHud();
  }

  public reloadPolaroidFilm(): boolean {
    if (
      this.mode !== 'playing' ||
      this.wakeCutscene.active ||
      this.studyPickupAnimTimer > 0 ||
      this.jumpscareTimer > 0 ||
      this.polaroidReloadTimer > 0 ||
      this.polaroidDevelopTimer > 0.25
    ) {
      return false;
    }
    if (!this.hasPolaroidCamera) {
      this.audio.playHurt();
      this.showToast(
        this.t(
          'Colete a Câmera Polaroid na escrivaninha da cabana.',
          'Pick up the Polaroid Camera on the cabin study desk.'
        )
      );
      return false;
    }
    const res = reloadPolaroidFilmPack(
      this.polaroidFilmRemaining,
      this.consumables.polaroidFilmCartridges
    );
    if (!res.ok) {
      this.audio.playHurt();
      this.showToast(
        res.reason === 'full'
          ? this.t(
              'A câmera já está com o filme cheio (10/10)!',
              'Camera film is already full (10/10)!'
            )
          : this.t(
              'Sem Filme Polaroid na mochila! Compre na Banca de Mapas & Lentes.',
              'No Polaroid Film in your backpack! Buy some at the Maps & Lenses Stall.'
            )
      );
      this.emitHud();
      return false;
    }
    this.polaroidFilmRemaining = res.nextRemaining;
    this.consumables = {
      ...this.consumables,
      polaroidFilmCartridges: res.nextCartridges,
    };
    if (this.leftHandItem === 'polaroid_film') {
      this.leftHandItem = 'none';
    }
    this.polaroidFilmHintText = null;
    this.polaroidFilmHintTimer = 0;
    if (this.polaroidViewfinderActive || this.polaroidEquipPhase !== 'stored') {
      this.closePolaroidViewfinder(false, true);
    }
    this.polaroidReloadTimer = POLAROID_RELOAD_ANIM_DURATION;
    this.viewmodel.setPolaroidFilmStatus(this.polaroidFilmRemaining, POLAROID_FILM_CAPACITY);
    this.syncBackpackContents();
    this.audio.playPolaroidReload();
    this.notifyProgressChanged(false);
    this.emitHud();
    return true;
  }

  private syncEquippedPotion() {
    if (this.leftHandItem === 'potion') {
      if (!this.equippedPotionId || this.craftedPotions[this.equippedPotionId] <= 0) {
        this.equippedPotionId = null;
        this.leftHandItem = 'none';
      }
      this.equippedIngredientId = null;
    } else if (this.leftHandItem === 'ingredient') {
      if (!this.equippedIngredientId || this.ingredients[this.equippedIngredientId] <= 0) {
        this.equippedIngredientId = null;
        this.leftHandItem = 'none';
      }
      this.equippedPotionId = null;
    } else if (this.leftHandItem === 'watering_can') {
      if (!this.hasWateringCan) {
        this.leftHandItem = 'none';
      }
      this.equippedPotionId = null;
      this.equippedIngredientId = null;
    } else if (this.leftHandItem === 'bestiary') {
      if (!this.hasBestiaryKit) {
        this.leftHandItem = 'none';
        this.resetBestiaryBookState();
      }
      this.equippedPotionId = null;
      this.equippedIngredientId = null;
    } else if (this.leftHandItem === 'recipe_book') {
      if (!this.hasRecipeBook) {
        this.leftHandItem = 'none';
        this.resetRecipeBookState();
      }
      this.equippedPotionId = null;
      this.equippedIngredientId = null;
    } else if (this.leftHandItem === 'polaroid_film') {
      if (this.consumables.polaroidFilmCartridges <= 0) {
        this.leftHandItem = 'none';
      }
      this.equippedPotionId = null;
      this.equippedIngredientId = null;
    } else if (this.leftHandItem === 'water_bucket') {
      if (!isHoldingWellBucket(this.dragonflyCare)) {
        this.leftHandItem = 'none';
      }
      this.equippedPotionId = null;
      this.equippedIngredientId = null;
    } else {
      this.equippedPotionId = null;
      this.equippedIngredientId = null;
    }
  }

  public equipPotionInHand(potionId: PotionId) {
    if (this.blockIfCarryingWellBucket()) return;
    const lang = this.settings.language;
    if (this.craftedPotions[potionId] <= 0) {
      this.audio.playHurt();
      const potionDisp = getPotionName(potionId, lang);
      this.showToast(
        this.t(`Sem ${potionDisp} na mochila.`, `No ${potionDisp} in your backpack.`)
      );
      return;
    }
    this.leftHandItem = 'potion';
    this.equippedPotionId = potionId;
    this.equippedIngredientId = null;
    this.wateringAnimTimer = 0;
    this.resetBestiaryBookState();
    this.resetRecipeBookState();
    this.activeOverlay = 'none';
    this.keysHeld.clear();
    this.audio.playTone(420, 0.07, 'triangle', 0.06);
    this.emitHud();
  }

  public equipIngredientInHand(ingredientId: IngredientId) {
    if (this.blockIfCarryingWellBucket()) return;
    const lang = this.settings.language;
    if (this.ingredients[ingredientId] <= 0) {
      this.audio.playHurt();
      const ingDisp = getIngredientName(ingredientId, lang, INGREDIENT_NAMES[ingredientId]);
      this.showToast(
        this.t(`Sem ${ingDisp} na mochila.`, `No ${ingDisp} in your backpack.`)
      );
      return;
    }
    this.leftHandItem = 'ingredient';
    this.equippedIngredientId = ingredientId;
    this.equippedPotionId = null;
    this.wateringAnimTimer = 0;
    this.resetBestiaryBookState();
    this.resetRecipeBookState();
    this.activeOverlay = 'none';
    this.keysHeld.clear();
    this.audio.playTone(460, 0.07, 'triangle', 0.055);
    this.emitHud();
  }

  public equipEmptyFlaskInHand() {
    if (this.blockIfCarryingWellBucket()) return;
    this.emptyFlasks = Math.max(1, this.emptyFlasks);
    this.leftHandItem = 'empty_flask';
    this.equippedPotionId = null;
    this.equippedIngredientId = null;
    this.wateringAnimTimer = 0;
    this.resetBestiaryBookState();
    this.resetRecipeBookState();
    this.audio.playItemCollect('tool');
    this.emitHud();
  }

  public unequipHandItem() {
    if (this.blockIfCarryingWellBucket()) return;
    this.leftHandItem = 'none';
    this.equippedPotionId = null;
    this.equippedIngredientId = null;
    this.wateringAnimTimer = 0;
    this.resetBestiaryBookState();
    this.resetRecipeBookState();
    this.audio.playTone(280, 0.05, 'triangle', 0.04);
    this.emitHud();
  }

  public unequipHandItems() {
    if (
      this.mode !== 'playing' ||
      this.wakeCutscene.active ||
      this.studyPickupAnimTimer > 0 ||
      this.jumpscareTimer > 0 ||
      this.roadGiantState.phase === 'pass_cutscene' ||
      this.roadGiantState.phase === 'crush_cutscene'
    ) {
      return;
    }
    const shouldUnequip = hasAnyHandOrUiToUnequip({
      leftHandItem: this.leftHandItem,
      polaroidViewfinderActive: this.polaroidViewfinderActive,
      polaroidEquipPhase: this.polaroidEquipPhase,
      activeOverlay: this.activeOverlay,
      activeStation: this.activeStation,
      hasDialogue: this.activeDialogue !== null,
      backpackPhase: this.backpackPhase,
      bestiaryBookPhase: this.bestiaryBookPhase,
      recipeBookPhase: this.recipeBookPhase,
      cameraFov: this.camera.fov,
    });
    if (!shouldUnequip) {
      return;
    }

    const hadOpenModalOrMenu =
      this.activeDialogue !== null ||
      this.activeStation !== 'none' ||
      this.activeOverlay !== 'none' ||
      this.backpackPhase !== 'closed';

    if (this.activeDialogue !== null) {
      this.activeDialogue = null;
    }
    if (this.activeStation !== 'none') {
      const wasOrderBoard = this.activeStation === 'order_board';
      this.activeStation = 'none';
      this.activeBedId = null;
      if (wasOrderBoard) {
        if (this.orderBoardZoomProgress > 0.001) {
          this.orderBoardFocusPhase = 'zooming_out';
        } else {
          this.orderBoardFocusPhase = 'idle';
          this.activeOrderBoardOrderId = null;
          this.activeOrderBoardSlotIndex = null;
        }
      }
    }
    if (this.activeOverlay !== 'none') {
      this.activeOverlay = 'none';
      this.activeGalleryPinId = null;
    }
    if (this.backpackPhase !== 'closed') {
      this.snapCloseBackpack3D();
    }

    if (
      this.polaroidViewfinderActive ||
      this.polaroidEquipPhase === 'raising' ||
      this.polaroidEquipPhase === 'ready' ||
      Math.abs(this.camera.fov - 70) > 0.01
    ) {
      this.polaroidViewfinderActive = false;
      this.polaroidEquipPhase = 'stored';
      this.polaroidRaiseProgress = 0;
      this.camera.fov = 70;
      this.camera.updateProjectionMatrix();
    }

    if (!hadOpenModalOrMenu && this.blockIfCarryingWellBucket()) {
      return;
    }

    const hadParcel = this.leftHandItem === 'parcel_box';
    if (!this.isHoldingWaterBucket()) {
      this.leftHandItem = 'none';
    }
    this.equippedPotionId = null;
    this.equippedIngredientId = null;
    this.wateringAnimTimer = 0;
    this.resetBestiaryBookState();
    this.resetRecipeBookState();
    if (hadParcel) {
      this.syncActiveParcelVisual();
    }
    if (hadOpenModalOrMenu) {
      this.keysHeld.clear();
      this.isDraggingLook = false;
      this.renderer.domElement.style.cursor = '';
    }
    this.audio.playTone(280, 0.05, 'triangle', 0.04);
    this.emitHud();
  }

  private syncActiveParcelVisual() {
    this.syncDerivedParcelState();
    const cargoLevel = getDragonflyCargoLevel(this.upgrades);
    const lang = this.settings.language;

    const handParcel = this.getHandParcel();
    const rackParcels = this.getRackParcels();

    if (handParcel) {
      const reinforced = handParcel.reinforced || hasFragileProtection(this.upgrades);
      const qty = Math.max(1, handParcel.potionCount ?? 1);
      const townDisp = getTownShortBoxName(handParcel.townId, lang);
      const potionDisp = getPotionName(handParcel.potionId, lang);
      this.viewmodel.updateParcelBoxTexture(
        townDisp,
        potionDisp,
        reinforced,
        qty,
        lang
      );
      this.world.updateDragonflyParcelTexture(
        townDisp,
        potionDisp,
        reinforced,
        qty,
        lang
      );
    }

    this.world.syncDragonflyCargoVisual(
      cargoLevel,
      rackParcels.map((rp) => ({
        townLabel: getTownShortBoxName(rp.townId, lang),
        potionLabel: getPotionName(rp.potionId, lang),
        reinforced: rp.reinforced || hasFragileProtection(this.upgrades),
        potionCount: Math.max(1, rp.potionCount ?? 1),
      })),
      lang
    );
  }

  private handleBoxImpactBreakage(reason: 'fall' | 'pull') {
    if (this.carriedParcels.length === 0) return;
    this.fragileBreakCooldown = 2.5;
    if (hasFragileProtection(this.upgrades)) {
      this.showToast(
        this.t(
          'Caixa Reforçada protegeu sua encomenda contra o impacto!',
          'Sturdy Seal protected your parcel from the impact!'
        )
      );
      return;
    }
    const targetParcel = this.getHandParcel() ?? this.carriedParcels[0];
    this.carriedParcels = this.carriedParcels.filter((p) => p.orderId !== targetParcel.orderId);
    this.syncActiveParcelVisual();
    this.audio.playHurt();
    this.showToast(
      reason === 'pull'
        ? this.t(
            'Sua Caixa Embalada quebrou ao ser puxada! Reforce na Loja de Frascos e Rolhas.',
            'Your Packed Box shattered while being dragged! Reinforce it at the Flask & Cork Shop.'
          )
        : this.t(
            'Sua Caixa Embalada quebrou na queda! Reforce na Loja de Frascos e Rolhas.',
            'Your Packed Box shattered in the fall! Reinforce it at the Flask & Cork Shop.'
          )
    );
    this.emitHud();
  }

  private deliverOrderBox(order: DeliveryOrder, keepShopOpen = false): boolean {
    const lang = this.settings.language;
    if (!isNightPeriod(this.hourFloat)) {
      this.audio.playHurt();
      this.showToast(
        this.t(
          'As entregas nas cidades só podem ser concluídas à noite. Volte ao anoitecer!',
          'Town deliveries can only be completed at night. Come back at dusk!'
        )
      );
      this.emitHud();
      return false;
    }
    if (!this.activeContractOrderIds.includes(order.id)) {
      this.audio.playHurt();
      this.showToast(
        this.t(
          'Este pedido não é um contrato ativo! Aceite-o no Mural da cabana antes.',
          'This order is not an active contract! Accept it on the cabin Order Board first.'
        )
      );
      this.emitHud();
      return false;
    }
    const tutorialRestriction = this.getTutorialOrderRestriction();
    if (tutorialRestriction.restricted && order.id !== tutorialRestriction.targetOrderId) {
      this.audio.playHurt();
      this.showToast(this.t(tutorialRestriction.reasonPt, tutorialRestriction.reasonEn));
      this.emitHud();
      return false;
    }
    const parcelIdx = this.carriedParcels.findIndex((p) => p.orderId === order.id);
    if (order.delivered || parcelIdx < 0) return false;

    const remainingParcels = this.carriedParcels.filter((_, i) => i !== parcelIdx);
    const hadRemaining = remainingParcels.length > 0;
    this.carriedParcels = remainingParcels.map((p, idx) =>
      idx === 0 ? { ...p, slot: 'hand' as const } : { ...p, slot: 'rack' as const }
    );

    order.delivered = true;
    this.completedDeliveriesCount += 1;
    this.dayDeliveriesCount += 1;
    const rainingNow = this.weatherState.kind !== 'clear';
    this.recordAchievementUpdate((s) => {
      s.totalDeliveries += 1;
      if (rainingNow) {
        s.deliveredInRain = true;
      }
      return true;
    }, true);
    this.traversalLeg = 'town';
    this.encounterPlan = generateRouteEncounterPlan(
      this.completedDeliveriesCount + 1,
      Math.random,
      DIFFICULTY_PROFILES[this.settings.difficulty].monsterEncounterAggro,
      { day: this.day, direction: 'inbound', tutorialCompleted: this.tutorialCompleted }
    );
    this.offRoadEncounterPlan = generateOffRoadEncounterPlan(
      this.completedDeliveriesCount + 1,
      Math.random,
      DIFFICULTY_PROFILES[this.settings.difficulty].monsterEncounterAggro,
      { day: this.day, direction: 'inbound', tutorialCompleted: this.tutorialCompleted }
    );
    this.offRoadTravelDist = 0;
    this.hasMonsterTrackPos = false;

    const completedOrderSnapshot: DeliveryOrder = { ...order, delivered: true };
    const reward = computeDeliveryReward(order, this.upgrades, lang, this.townReputation);
    if (reward.consumedSeal && this.upgrades.fragileSeals > 0) {
      this.upgrades = {
        ...this.upgrades,
        fragileSeals: this.upgrades.fragileSeals - 1,
      };
    }
    this.barkCoins += reward.coins;
    if (
      this.day === 2 &&
      !this.tutorialProgress.completedDays.includes(2) &&
      this.upgrades.lanternLevel < 1 &&
      this.barkCoins < 120
    ) {
      this.barkCoins = 120;
    }
    this.score += reward.score;

    // Recupera reputação da cidade ao concluir o pedido corretamente e move para o Histórico
    this.townReputation = adjustTownReputation(
      this.townReputation,
      order.townId,
      REP_DELIVERY_SUCCESS
    ).next;
    this.syncTownCrystalsVisual();
    const historyEntry = createOrderHistoryEntry(
      completedOrderSnapshot,
      reward.coins,
      this.day,
      formatClock(this.hourFloat)
    );
    this.orderHistory = [historyEntry, ...this.orderHistory].slice(0, ORDER_HISTORY_MAX_ENTRIES);

    this.activeContractOrderIds = this.activeContractOrderIds.filter((id) => id !== order.id);
    const replenished = replenishDeliveredOrderSlot(
      this.deliveries,
      order.id,
      this.nextOrderSequence,
      Math.random,
      this.day
    );
    this.deliveries = replenished.deliveries;
    this.nextOrderSequence = replenished.nextOrderSequence;

    if (hadRemaining) {
      this.leftHandItem = 'parcel_box';
    } else if (this.leftHandItem === 'parcel_box') {
      this.leftHandItem = 'none';
    }

    this.syncDeliveryVisuals();
    syncTownVillagerOrders(this.world.townResidents, this.deliveries);
    this.syncActiveParcelVisual();
    this.syncOrderBoardVisual();
    this.syncPackingCrateVisual(false);
    this.audio.playDelivery();
    this.triggerOrderStampCutscene('completed', [completedOrderSnapshot], 'delivered', false);
    if (order.townId === 'mushroom_skylight') {
      this.triggerNarrativeCutscene('claraboia_first_delivery');
    }

    const bonusStr = reward.bonusNote ? ` (${reward.bonusNote})` : '';
    const dlgLines = getRecipientDialogue(order, lang);
    const newTownDisp = getTownName(replenished.newOrder.townId, lang, replenished.newOrder.townName);
    this.showToast(
      hadRemaining
        ? this.t(
            `${dlgLines.deliveredLine} +${reward.coins} moedas${bonusStr}! A próxima encomenda já está em suas mãos [4].`,
            `${dlgLines.deliveredLine} +${reward.coins} coins${bonusStr}! Your next parcel is now in hand [4].`
          )
        : this.t(
            `+${reward.coins} moedas${bonusStr}! Novo pedido #${replenished.newOrder.orderNumber} (${newTownDisp}) disponível no Mural!`,
            `+${reward.coins} coins${bonusStr}! New order #${replenished.newOrder.orderNumber} (${newTownDisp}) pinned on the Board!`
          )
    );
    if (!keepShopOpen) {
      this.activeDialogue = null;
      this.keysHeld.clear();
    }
    this.notifyProgressChanged(true);
    this.sendCoopEconomySync('delivery');
    this.emitHud();
    return true;
  }

  public confirmRecipientDelivery() {
    const dlg = this.activeDialogue;
    if (!dlg) return;
    const lang = this.settings.language;

    if (!isNightPeriod(this.hourFloat)) {
      this.audio.playHurt();
      this.showToast(
        this.t(
          'As entregas nas cidades só podem ser concluídas à noite. Volte ao anoitecer!',
          'Town deliveries can only be completed at night. Come back at dusk!'
        )
      );
      this.emitHud();
      return;
    }

    let order: DeliveryOrder | undefined;
    if (dlg.kind === 'recipient') {
      order = this.deliveries.find(
        (d) => d.id === dlg.orderId && this.activeContractOrderIds.includes(d.id)
      );
    } else {
      const shopTownId = SHOP_CATALOG[dlg.shopId]?.townId;
      if (shopTownId) {
        const carriedForTown =
          this.carriedParcels.find(
            (p) =>
              p.slot === 'hand' &&
              p.townId === shopTownId &&
              this.activeContractOrderIds.includes(p.orderId)
          ) ??
          this.carriedParcels.find(
            (p) =>
              p.townId === shopTownId &&
              this.activeContractOrderIds.includes(p.orderId)
          );
        order =
          carriedForTown
            ? this.deliveries.find((d) => !d.delivered && d.id === carriedForTown.orderId)
            : undefined;
      }
    }

    if (!order || order.delivered) {
      if (dlg.kind === 'recipient') {
        this.closeDialogueModal();
      }
      return;
    }
    const hasMatchingParcel = this.carriedParcels.some((p) => p.orderId === order.id);
    if (!hasMatchingParcel) {
      if (this.carriedParcels.length > 0 && dlg.kind === 'recipient') {
        this.handleWrongDeliveryAttempt(order);
        return;
      }
      this.audio.playHurt();
      const townDisp = getTownName(order.townId, lang, order.townName);
      const boxName = getPackedBoxLabel(townDisp, lang);
      const potionDisp = getPotionName(order.potionId, lang);
      if (this.craftedPotions[order.potionId] > 0) {
        this.showToast(
          this.t(
            `Poção solta não é aceita! Vá à Estação de Embalagem para gerar ${boxName}.`,
            `Loose potions aren't accepted! Visit the Packing Bench to seal ${boxName}.`
          )
        );
      } else {
        this.showToast(
          this.t(
            `Falta misturar ${potionDisp} no Caldeirão e lacrar ${boxName} na Estação de Embalagem!`,
            `Brew ${potionDisp} in the Cauldron and seal ${boxName} at the Packing Bench first!`
          )
        );
      }
      return;
    }
    this.deliverOrderBox(order, dlg.kind === 'shop');
  }

  private getDeliveredTodayCountForCurrentDay(): number {
    return getDeliveredTodayCount({
      day: this.day,
      deliveries: this.deliveries,
      deliveredTodayCount: this.dayDeliveriesCount,
      orderHistory: this.orderHistory,
    });
  }

  private getTutorialOrderRestriction() {
    return getTutorialOrderRestriction({
      day: this.day,
      tutorialProgress: this.tutorialProgress,
      deliveries: this.deliveries,
      deliveredTodayCount: this.dayDeliveriesCount,
      orderHistory: this.orderHistory,
      lanternLevel: this.upgrades.lanternLevel,
    });
  }

  public selectActiveOrder(orderId: string): { ok: boolean; message: string } {
    const tutorialRestriction = this.getTutorialOrderRestriction();
    if (
      tutorialRestriction.restricted &&
      !this.activeContractOrderIds.includes(orderId) &&
      orderId !== tutorialRestriction.targetOrderId
    ) {
      const msg = this.t(tutorialRestriction.reasonPt, tutorialRestriction.reasonEn);
      this.audio.playHurt();
      this.showToast(msg);
      this.emitHud();
      return { ok: false, message: msg };
    }
    const res = selectOrderContracts(
      orderId,
      this.activeContractOrderIds,
      this.deliveries,
      this.carriedParcels,
      this.droppedBoxTownId,
      isNightPeriod(this.hourFloat),
      getMaxActiveParcels(this.upgrades),
      this.settings.language,
      this.hourFloat
    );
    this.activeContractOrderIds = res.activeContractOrderIds;
    this.activeContractOrderId = this.activeContractOrderIds[0] ?? null;
    if (!res.ok) {
      this.audio.playHurt();
      this.showToast(res.message);
    } else {
      this.audio.playInteract();
    }
    this.syncDeliveryVisuals();
    this.syncOrderBoardVisual();
    this.syncPackingCrateVisual(false);
    this.notifyProgressChanged(false);
    this.sendCoopEconomySync('order_change');
    this.emitHud();
    return { ok: res.ok, message: res.message };
  }

  public abandonActiveOrder(orderId?: string) {
    const res = abandonOrderContract(
      orderId ?? null,
      this.activeContractOrderIds,
      this.deliveries,
      this.craftedPotions,
      this.carriedParcels,
      this.droppedBoxTownId,
      this.settings.language
    );
    if (!res.ok) {
      this.audio.playHurt();
      this.showToast(res.message);
      this.emitHud();
      return;
    }
    this.activeContractOrderIds = res.activeContractOrderIds;
    this.activeContractOrderId = this.activeContractOrderIds[0] ?? null;
    this.craftedPotions = res.craftedPotions;
    this.carriedParcels = res.carriedParcels;
    this.packedBoxes = res.packedBoxes;
    this.droppedBoxTownId = res.droppedBoxTownId;
    if (this.droppedBoxTownId === null) {
      this.droppedParcel = null;
      this.world.droppedParcelGroup.visible = false;
    }
    this.syncDeliveryVisuals();
    this.syncActiveParcelVisual();
    this.syncEquippedPotion();
    this.syncOrderBoardVisual();
    this.syncPackingCrateVisual(false);
    this.audio.playInteract();
    this.notifyProgressChanged(false);
    this.sendCoopEconomySync('order_change');
    this.emitHud();
  }

  public packOrderBox(orderId: string) {
    const order = this.deliveries.find((d) => d.id === orderId);
    if (!order) return;
    const tutorialRestriction = this.getTutorialOrderRestriction();
    if (tutorialRestriction.restricted && order.id !== tutorialRestriction.targetOrderId) {
      this.audio.playHurt();
      this.showToast(this.t(tutorialRestriction.reasonPt, tutorialRestriction.reasonEn));
      this.emitHud();
      return;
    }
    const res = packOrderIntoCarriedParcels(
      order,
      this.craftedPotions,
      this.carriedParcels,
      this.activeContractOrderIds,
      getMaxActiveParcels(this.upgrades),
      hasFragileProtection(this.upgrades),
      this.settings.language
    );
    if (!res.ok) {
      this.audio.playHurt();
      this.showToast(res.message);
      this.emitHud();
      return;
    }
    this.craftedPotions = res.craftedPotions;
    this.carriedParcels = res.carriedParcels;
    this.packedBoxes = res.packedBoxes;
    if (res.packedSlot === 'hand') {
      this.leftHandItem = 'parcel_box';
      this.equippedPotionId = null;
      this.equippedIngredientId = null;
    }
    this.syncActiveParcelVisual();
    this.audio.playDelivery();
    this.emitHud();
  }

  // [Plantio das Flores nos Canteiros] Aceita mudas explícitas ou unidade colhida das 6 espécies
  private getPlantableCount(seedId: PlantIngredientId): number {
    const seedAmt = this.seeds[seedId] ?? 0;
    return seedAmt > 0 ? seedAmt : this.ingredients[seedId] ?? 0;
  }

  private getTotalPlantableSeedsCount(): number {
    let total = 0;
    for (const pid of PLANT_IDS) {
      total += this.getPlantableCount(pid);
    }
    return total;
  }

  public plantSeedInActiveBed(seedId: PlantIngredientId) {
    if (!this.activeBedId) return;
    const bed = this.gardenBeds.find((b) => b.id === this.activeBedId);
    if (!bed || !isGardenBedUnlocked(bed)) return;
    if (this.getPlantableCount(seedId) <= 0) {
      return;
    }
    const res = plantSeedInBed(bed, seedId, this.settings.language);
    if (!res.ok) {
      return;
    }
    if ((this.seeds[seedId] ?? 0) > 0) {
      this.seeds[seedId] -= 1;
    } else if ((this.ingredients[seedId] ?? 0) > 0) {
      this.ingredients[seedId] -= 1;
    }
    this.notifyProgressChanged(false);
    this.syncAllGardenVisuals();
    this.audio.playInteract();
    this.emitHud();
    this.closeStationModal();
  }

  public useSoundFlask() {
    if (this.consumables.soundFlasks <= 0) {
      this.showToast(
        this.t(
          'Sem Frasco de Suspiro/Som (compre na Loja de Frascos e Rolhas).',
          'No Sigh/Sound Flasks left (buy at the Flask & Cork Shop).'
        )
      );
      return;
    }
    this.consumables = {
      ...this.consumables,
      soundFlasks: this.consumables.soundFlasks - 1,
    };
    let repelled = 0;
    for (const m of this.world.monsters) {
      if (!m.group.visible) continue;
      const dist = Math.hypot(m.sim.x - this.body.x, m.sim.z - this.body.z);
      if (dist < 24) {
        if (m.sim.archetype === 'parcel_thief' && m.sim.state === 'fleeing' && this.thiefStolenTownId) {
          this.restoreStolenParcelSafe();
        }
        m.sim.cooldown = 6.5;
        m.sim.state = m.sim.archetype === 'magpie_fairy' ? 'scared' : 'passing';
        m.sim.timer = 4.5;
        repelled += 1;
      }
    }
    this.audio.playPotionConsume('sound');
    this.emitHud();
  }

  public useFairySweet() {
    if (this.consumables.fairySweets <= 0) {
      this.showToast(
        this.t(
          'Sem Doces Brilhantes (compre na Botica de Viagem).',
          'No Glowing Candies left (buy at the Travel Apothecary).'
        )
      );
      return;
    }
    this.consumables = {
      ...this.consumables,
      fairySweets: this.consumables.fairySweets - 1,
    };
    for (const m of this.world.monsters) {
      if (m.group.visible && m.sim.archetype === 'magpie_fairy') {
        m.sim.state = 'scared';
        m.sim.cooldown = 14.0;
        m.sim.timer = 4.0;
        m.sim.stealProgress = 0;
      }
    }
    this.audio.playPotionConsume('sweet');
    this.emitHud();
  }

  public useSprintTonic() {
    if (this.consumables.sprintTonics <= 0) {
      this.showToast(
        this.t(
          'Sem Tônico de Corrida (compre na Botica de Viagem).',
          'No Swift Tonics left (buy at the Travel Apothecary).'
        )
      );
      return;
    }
    this.consumables = {
      ...this.consumables,
      sprintTonics: this.consumables.sprintTonics - 1,
    };
    this.sprintBoostTimer = 20;
    this.stamina = this.maxStamina;
    this.body.staminaExhausted = false;
    this.audio.playPotionConsume('sprint');
    this.emitHud();
  }

  public useWarmElixir() {
    if (this.mode !== 'playing') return;
    if (this.consumables.warmElixirs <= 0) {
      this.audio.playHurt();
      this.showToast(
        this.t(
          'Sem Elixir Térmico (misture Óleo Luminoso + Folha de Cinza + Flor-de-Orvalho no Caldeirão).',
          'No Thermal Elixir left (mix Luminous Oil + Ashleaf + Dewflower in the Cauldron).'
        )
      );
      return;
    }
    this.consumables = {
      ...this.consumables,
      warmElixirs: this.consumables.warmElixirs - 1,
    };
    this.coldImmunityTimer = WARM_ELIXIR_DURATION;
    if (!this.coldState.pendingCold) {
      this.coldState.exposure = Math.max(0, this.coldState.exposure - 40);
    }
    this.persistColdState();
    this.audio.playPotionConsume('tea');
    this.notifyProgressChanged(false);
    this.emitHud();
  }

  private persistColdState() {
    savePersistedColdState(this.coldState, this.sneezeCooldown);
  }

  private persistRaincoatState() {
    savePersistedRaincoatState(this.hasRaincoat, this.wearingRaincoat);
  }

  private persistMushroomCoatState() {
    savePersistedMushroomCoatState(this.hasMushroomCoat, this.wearingMushroomCoat);
  }

  private triggerSneeze() {
    this.sneezeCooldown = rollNextSneezeDelay();
    this.sneezeAnimTimer = SNEEZE_ANIM_DURATION;
    this.sneezeAnimId += 1;
    this.trauma = Math.min(1, this.trauma + 0.16);
    this.audio.playSneeze();
    const startledBySneeze = scareFaunaOnSneeze(this.world.critters, this.body.x, this.body.z, 12.5);
    if (startledBySneeze > 0) {
      const closestScared = this.world.critters.find(
        (c) => !c.captured && c.scaredTimer > 0 && Math.hypot(c.interactable.x - this.body.x, c.interactable.z - this.body.z) <= 12.5
      );
      if (closestScared) {
        this.audio.playAnimalSound3D(
          closestScared.kind,
          closestScared.interactable.x,
          closestScared.interactable.y,
          closestScared.interactable.z,
          {
            scared: true,
            pitchJitter: closestScared.vocalPitchJitter,
            onPlayedProfile: (profile) => {
              if (closestScared.kind === 'frog') {
                triggerFrogVocalSacSync(closestScared, profile);
              }
            },
          }
        );
      }
    }
    // Espirro perto de morcegos também os assusta temporariamente
    for (const b of this.world.bats) {
      if (b.captured || b.cooldown > 0) continue;
      if (Math.hypot(b.x - this.body.x, b.z - this.body.z) <= 12.5) {
        b.scaredTimer = 4.5;
      }
    }
    this.persistColdState();
    this.emitHud();
  }

  public useHotTea() {
    if (this.mode !== 'playing') return;
    if (this.consumables.hotTeas <= 0) {
      this.audio.playHurt();
      this.showToast(
        this.t(
          'Sem Chá Quente na bolsa (compre na Botica de Viagem ou Loja de Frascos).',
          'No Hot Tea in your bag (buy at the Travel Apothecary or Flask Shop).'
        )
      );
      return;
    }
    this.consumables = {
      ...this.consumables,
      hotTeas: this.consumables.hotTeas - 1,
    };
    const hadCold = this.coldState.hasCold || this.coldState.pendingCold;
    this.coldState.hasCold = false;
    this.coldState.pendingCold = false;
    this.coldState.coldNightsRemaining = 0;
    this.coldState.exposure = Math.max(0, this.coldState.exposure - 50);
    this.sneezeCooldown = 0;
    this.sneezeAnimTimer = 0;
    this.syncEffectiveColdCaps(true);
    this.stamina = Math.min(this.maxStamina, this.stamina + 30);
    this.body.staminaExhausted = false;
    this.persistColdState();
    if (hadCold) {
      this.recordAchievementUpdate((s) => {
        if (s.curedColdWithTea) return false;
        s.curedColdWithTea = true;
        return true;
      }, true);
    }
    this.audio.playHotTeaDrink();
    this.notifyProgressChanged(false);
    this.emitHud();
  }

  public useHealingPotion() {
    const check = canStartHealPotion(
      this.potionsCarried,
      this.health,
      this.maxHealth,
      this.healAnimTimer
    );
    if (!check.ok) {
      if (check.reason === 'empty') {
        this.showToast(
          this.t(
            'Sem poções de cura na bolsa! Misture no Caldeirão.',
            'No healing potions in your bag! Brew some in the Cauldron.'
          )
        );
      } else if (check.reason === 'full') {
        this.showToast(this.t('Sua vitalidade já está cheia.', 'Your vitality is already full.'));
      }
      return;
    }

    this.healAnimTimer = HEAL_ANIM_DURATION;
    this.healAnimId += 1;
    this.audio.playHealPotionDrink();
    this.emitHud();
  }

  public toggleLanternMode() {
    this.lanternMode = nextLanternMode(this.lanternMode);
    this.audio.playLanternSwitch(this.lanternMode === 'strong');
    this.emitHud();
  }

  public equipRaincoatFromInventory() {
    if (this.mode !== 'playing' || !this.hasRaincoat || this.wearingRaincoat) return;
    if (this.wearingMushroomCoat) {
      this.wearingMushroomCoat = false;
      this.persistMushroomCoatState();
    }
    this.wearingRaincoat = true;
    this.coatEquipAnimTimer = COAT_EQUIP_ANIM_DURATION;
    this.protagonist.syncEquipment(this.wearingRaincoat, this.wearingMushroomCoat);
    this.persistRaincoatState();
    this.syncBackpackContents();
    this.audio.playRaincoatToggle(true);
    this.notifyProgressChanged(false);
    this.emitHud();
  }

  public unequipRaincoat() {
    if (this.mode !== 'playing' || !this.hasRaincoat || !this.wearingRaincoat) return;
    this.wearingRaincoat = false;
    this.coatEquipAnimTimer = 0;
    this.protagonist.syncEquipment(this.wearingRaincoat, this.wearingMushroomCoat);
    this.persistRaincoatState();
    this.syncBackpackContents();
    this.audio.playRaincoatToggle(false);
    this.notifyProgressChanged(false);
    this.emitHud();
  }

  public equipMushroomCoatFromInventory() {
    if (this.mode !== 'playing' || !this.hasMushroomCoat || this.wearingMushroomCoat) return;
    if (this.wearingRaincoat) {
      this.wearingRaincoat = false;
      this.persistRaincoatState();
    }
    this.wearingMushroomCoat = true;
    this.coatEquipAnimTimer = COAT_EQUIP_ANIM_DURATION;
    this.protagonist.syncEquipment(this.wearingRaincoat, this.wearingMushroomCoat);
    this.persistMushroomCoatState();
    this.syncBackpackContents();
    this.audio.playRaincoatToggle(true);
    this.notifyProgressChanged(false);
    this.emitHud();
  }

  public unequipMushroomCoat() {
    if (this.mode !== 'playing' || !this.hasMushroomCoat || !this.wearingMushroomCoat) return;
    this.wearingMushroomCoat = false;
    this.coatEquipAnimTimer = 0;
    this.protagonist.syncEquipment(this.wearingRaincoat, this.wearingMushroomCoat);
    this.persistMushroomCoatState();
    this.syncBackpackContents();
    this.audio.playRaincoatToggle(false);
    this.notifyProgressChanged(false);
    this.emitHud();
  }

  private unequipActiveCoat() {
    if (this.hasRaincoat && this.wearingRaincoat) {
      this.unequipRaincoat();
    } else if (this.hasMushroomCoat && this.wearingMushroomCoat) {
      this.unequipMushroomCoat();
    }
  }

  public useOilFlask() {
    if (this.oilFlasks <= 0) {
      this.showToast(
        this.t(
          'Sem frascos de óleo! Misture no Caldeirão ou use o Barril da cabana.',
          'No oil flasks left! Brew in the Cauldron or use the cabin Barrel.'
        )
      );
      return;
    }
    if (this.lanternOil >= this.maxLanternOil - 1) {
      return;
    }
    this.oilFlasks -= 1;
    this.lanternOil = Math.min(this.maxLanternOil, this.lanternOil + 45);
    this.emberAnnounced = false;
    if (this.lanternMode === 'off') this.lanternMode = 'low';
    this.audio.playPotionConsume('oil');
    this.emitHud();
  }

  private syncCauldronVisuals() {
    const evalMix = this.getCachedCauldronEval(this.settings.language);
    this.world.syncCauldronVisual(
      evalMix.brewHex,
      evalMix.emissiveHex,
      evalMix.state,
      this.cauldronIngredients.length,
      isCabinHearthLit(this.cabinFireState)
    );
  }

  private addIngredientToCauldron(id: IngredientId) {
    const lang = this.settings.language;
    if (!canCauldronHeat(this.cabinFireState)) {
      this.audio.playColdCauldronClank();
      this.showToast(
        this.t(
          'O caldeirão está frio! A fogueira da cabana apagou — reacenda com gravetos antes de fazer poções.',
          'The cauldron is cold! The cabin hearth is out — relight it with sticks before brewing.'
        )
      );
      this.emitHud();
      return;
    }
    const ingDisp = getIngredientName(id, lang, INGREDIENT_NAMES[id]);
    if (this.ingredients[id] <= 0) {
      this.syncEquippedPotion();
      this.audio.playHurt();
      this.showToast(this.t(`Sem ${ingDisp} na mochila.`, `No ${ingDisp} in your backpack.`));
      this.emitHud();
      return;
    }
    if (this.cauldronIngredients.length >= MAX_CAULDRON_INGREDIENTS) {
      this.audio.playHurt();
      this.showToast(
        this.t(
          'Caldeirão cheio (3/3). Aperte [F] para esvaziar ou engarrafe com Frasco Vazio!',
          'Cauldron full (3/3). Press [F] to empty or bottle with an Empty Flask!'
        )
      );
      return;
    }

    this.ingredients[id] -= 1;
    if (this.ingredients[id] <= 0) {
      this.leftHandItem = 'none';
      this.equippedIngredientId = null;
    }

    this.cauldronIngredients.push(id);
    const evalMix = evaluateCauldronMix(this.cauldronIngredients, lang);
    this.syncCauldronVisuals();
    this.world.spawnCauldronSplash(evalMix.brewHex, evalMix.state === 'ready');
    this.audio.playCauldronBubble(evalMix.state === 'ready', evalMix.state === 'spoiled');

    if (evalMix.state === 'ready' && evalMix.craftResult) {
      const newlyDiscovered = this.markRecipeDiscovered(evalMix.craftResult.recipeId);
      if (newlyDiscovered) {
        this.showToast(
          this.t(
            `Nova receita descoberta no Livro de Receitas [Q]: ${evalMix.craftResult.title}!`,
            `New recipe discovered in the Recipe Book [Q]: ${evalMix.craftResult.title}!`
          )
        );
      }
    } else if (evalMix.state === 'spoiled') {
      this.showToast(
        this.t(
          `${ingDisp} estragou a mistura! Aperte [F] olhando para o caldeirão para esvaziar.`,
          `${ingDisp} spoiled the brew! Press [F] while looking at the cauldron to empty it.`
        )
      );
    }
    this.emitHud();
  }

  private emptyCauldron() {
    if (this.cauldronIngredients.length === 0) return;
    this.cauldronIngredients = [];
    this.syncCauldronVisuals();
    this.audio.playCauldronEmpty();
    this.emitHud();
  }

  private bottleReadyCauldron() {
    const lang = this.settings.language;
    const evalMix = evaluateCauldronMix(this.cauldronIngredients, lang);
    if (evalMix.state !== 'ready' || !evalMix.craftResult) return;
    if (!this.isHoldingEmptyFlask()) {
      this.audio.playHurt();
      this.showToast(
        this.t(
          'Pegue um Frasco Vazio no Cesto ao lado do caldeirão [E] para engarrafar!',
          'Pick up an Empty Flask from the Basket beside the cauldron [E] to bottle it!'
        )
      );
      return;
    }

    const res = evalMix.craftResult;
    this.markRecipeDiscovered(res.recipeId);
    this.recordAchievementUpdate((s) => {
      s.potionsBrewed += 1;
      return true;
    });
    const readyHex = evalMix.brewHex;
    this.emptyFlasks = Math.max(0, this.emptyFlasks - 1);
    this.cauldronIngredients = [];
    this.syncCauldronVisuals();
    this.world.spawnCauldronSplash(readyHex, true);
    this.audio.playBottlingPotion();

    if (res.kind === 'order_potion' && res.potionId) {
      this.craftedPotions[res.potionId] += 1;
      // Empty flask in hand turns directly into the bottled ready potion in hand
      this.leftHandItem = 'potion';
      this.equippedPotionId = res.potionId;
      this.equippedIngredientId = null;

      let bonusTotal = evalMix.bonusExtraBottle ? 1 : 0;
      const extraChance = getCauldronExtraBottleChance(this.upgrades);
      if (extraChance > 0 && Math.random() < extraChance) {
        bonusTotal += 1;
      }
      let bonusOnShelf = 0;
      let bonusInBag = 0;
      for (let i = 0; i < bonusTotal; i++) {
        const emptySlot = findFirstEmptyShelfSlot(this.shelfSlots);
        if (emptySlot >= 0) {
          this.shelfSlots[emptySlot] = res.potionId;
          bonusOnShelf += 1;
        } else {
          this.craftedPotions[res.potionId] += 1;
          bonusInBag += 1;
        }
      }
      if (bonusOnShelf > 0) {
        this.world.syncPotionShelf(this.shelfSlots, this.highlightedShelfSlot);
      }
    } else if (res.kind === 'lantern_oil') {
      this.leftHandItem = 'none';
      this.equippedPotionId = null;
      this.equippedIngredientId = null;
      if (res.oilGain) {
        this.lanternOil = Math.min(this.maxLanternOil, this.lanternOil + res.oilGain);
        this.emberAnnounced = false;
      }
      if (res.healthGain) {
        this.health = Math.min(this.maxHealth, this.health + res.healthGain);
      }
      if (res.fairySweetGain) {
        this.consumables.fairySweets += res.fairySweetGain;
      }
      if (res.sprintTonicGain) {
        this.consumables.sprintTonics += res.sprintTonicGain;
      }
      if (res.warmElixirGain) {
        this.consumables.warmElixirs = Math.min(
          4,
          this.consumables.warmElixirs + res.warmElixirGain
        );
      }
      if (res.soundFlaskGain) {
        this.consumables.soundFlasks += res.soundFlaskGain;
      }
      if (res.oilFlaskGain) {
        this.addOilFlasksClamped(res.oilFlaskGain);
      }
    } else {
      this.leftHandItem = 'none';
      this.equippedPotionId = null;
      this.equippedIngredientId = null;
      if (res.healthPotionGain) {
        this.potionsCarried = Math.min(this.maxPotions, this.potionsCarried + res.healthPotionGain);
      }
      if (res.healthGain) {
        this.health = Math.min(this.maxHealth, this.health + res.healthGain);
      }
      if (res.oilGain) {
        this.lanternOil = Math.min(this.maxLanternOil, this.lanternOil + res.oilGain);
        this.emberAnnounced = false;
      }
      if (res.soundFlaskGain) {
        this.consumables.soundFlasks += res.soundFlaskGain;
      }
      if (res.fairySweetGain) {
        this.consumables.fairySweets += res.fairySweetGain;
      }
      if (res.sprintTonicGain) {
        this.consumables.sprintTonics += res.sprintTonicGain;
      }
      if (res.warmElixirGain) {
        this.consumables.warmElixirs = Math.min(
          4,
          this.consumables.warmElixirs + res.warmElixirGain
        );
      }
    }
    this.syncBackpackContents();
    this.emitHud();
  }

  private getUnpackedActiveOrders(): DeliveryOrder[] {
    return this.activeContractOrderIds
      .map((id) => this.deliveries.find((d) => d.id === id && !d.delivered))
      .filter(
        (o): o is DeliveryOrder =>
          Boolean(o) && !this.carriedParcels.some((p) => p.orderId === o!.id)
      );
  }

  private getPackingBenchMatchingOrder(potionId?: PotionId | null): DeliveryOrder | undefined {
    const pid = potionId ?? this.packingBenchPotions[0] ?? null;
    if (!pid) return undefined;
    return this.getUnpackedActiveOrders().find((o) => o.potionId === pid);
  }

  private getPackingBenchRequiredCount(): number {
    const benchOrder = this.getPackingBenchMatchingOrder();
    if (benchOrder) return getOrderRequiredCount(benchOrder);
    if (this.packingBenchPotions.length >= 2) return this.packingBenchPotions.length;
    if (this.isHoldingPotion() && this.equippedPotionId) {
      const heldOrder = this.getPackingBenchMatchingOrder(this.equippedPotionId);
      if (heldOrder) return getOrderRequiredCount(heldOrder);
    }
    return 1;
  }

  private syncPackingCrateVisual(sealedVisual = false) {
    this.packingBenchPotionId = this.packingBenchPotions[0] ?? null;
    this.world.syncPackingCrate(
      this.packingBenchPotions,
      sealedVisual,
      this.getPackingBenchRequiredCount()
    );
  }

  private retrievePotionFromPackingCrate() {
    if (this.packingBenchPotions.length === 0) return;
    const pid = this.packingBenchPotions.pop()!;
    this.packingBenchPotionId = this.packingBenchPotions[0] ?? null;
    this.packingSealedFlashTimer = 0;
    this.craftedPotions[pid] += 1;
    this.syncPackingCrateVisual(false);
    if (this.leftHandItem === 'none') {
      this.leftHandItem = 'potion';
      this.equippedPotionId = pid;
      this.equippedIngredientId = null;
    }
    this.audio.playInteract();
    this.emitHud();
  }

  private handlePackingBenchInteract() {
    const lang = this.settings.language;
    if (this.packingBenchPotions.length === 0) {
      if (!this.isHoldingPotion() || !this.equippedPotionId) {
        this.audio.playHurt();
        this.showToast(
          this.t(
            'Segure uma poção pela Mochila [1] ou Estante para colocar na caixa aberta.',
            'Hold a potion from your Backpack [1] or Shelf to place it in the open crate.'
          )
        );
        return;
      }
      const pid = this.equippedPotionId;
      this.craftedPotions[pid] -= 1;
      this.packingBenchPotions = [pid];
      this.packingBenchPotionId = pid;
      this.packingSealedFlashTimer = 0;
      this.leftHandItem = 'none';
      this.equippedPotionId = null;
      this.equippedIngredientId = null;
      this.syncPackingCrateVisual(false);
      this.audio.playBoxPack();
      this.emitHud();
      return;
    }

    const benchPid = this.packingBenchPotions[0];
    const benchPotionDisp = getPotionName(benchPid, lang);
    const activeOrders = this.getUnpackedActiveOrders();
    const tutorialRestriction = this.getTutorialOrderRestriction();
    const matchingOrder = activeOrders.find(
      (o) =>
        o.potionId === benchPid &&
        (!tutorialRestriction.restricted || o.id === tutorialRestriction.targetOrderId)
    );
    const maxParcels = getMaxActiveParcels(this.upgrades);
    const reqCount = matchingOrder ? getOrderRequiredCount(matchingOrder) : 1;

    // Allow placing a 2nd matching potion into the larger crate
    if (
      this.isHoldingPotion() &&
      this.equippedPotionId === benchPid &&
      this.packingBenchPotions.length < reqCount
    ) {
      const pid = this.equippedPotionId;
      this.craftedPotions[pid] -= 1;
      this.packingBenchPotions = [...this.packingBenchPotions, pid];
      this.packingSealedFlashTimer = 0;
      this.leftHandItem = 'none';
      this.equippedPotionId = null;
      this.equippedIngredientId = null;
      this.syncPackingCrateVisual(false);
      this.audio.playBoxPack();
      this.emitHud();
      return;
    }

    if (!matchingOrder || this.carriedParcels.length >= maxParcels) {
      this.retrievePotionFromPackingCrate();
      if (activeOrders.length === 0) {
        this.showToast(
          this.t(
            'Aceite um pedido no Mural antes de lacrar!',
            'Accept an order on the Board before sealing!'
          )
        );
      } else if (
        tutorialRestriction.restricted &&
        activeOrders.some((o) => o.potionId === benchPid)
      ) {
        this.showToast(this.t(tutorialRestriction.reasonPt, tutorialRestriction.reasonEn));
      } else if (!matchingOrder) {
        const expectedNames = activeOrders
          .map((o) => getPotionName(o.potionId, lang))
          .join(this.t(' ou ', ' or '));
        this.showToast(
          this.t(
            `Contrato(s) ativo(s) pedem ${expectedNames}.`,
            `Active contract(s) require ${expectedNames}.`
          )
        );
      }
      return;
    }

    if (this.packingBenchPotions.length < reqCount) {
      this.audio.playHurt();
      this.showToast(
        this.t(
          `Falta ${reqCount - this.packingBenchPotions.length}x ${benchPotionDisp} (${
            this.packingBenchPotions.length
          }/${reqCount}) para lacrar esta encomenda!`,
          `Need ${reqCount - this.packingBenchPotions.length}x ${benchPotionDisp} (${
            this.packingBenchPotions.length
          }/${reqCount}) to seal this parcel!`
        )
      );
      this.emitHud();
      return;
    }

    const benchCount = this.packingBenchPotions.length;
    const tempPotions = {
      ...this.craftedPotions,
      [benchPid]: this.craftedPotions[benchPid] + benchCount,
    };
    const res = packOrderIntoCarriedParcels(
      matchingOrder,
      tempPotions,
      this.carriedParcels,
      this.activeContractOrderIds,
      maxParcels,
      hasFragileProtection(this.upgrades),
      lang
    );
    if (!res.ok) {
      this.audio.playHurt();
      this.showToast(res.message);
      this.emitHud();
      return;
    }
    this.craftedPotions = res.craftedPotions;
    this.carriedParcels = res.carriedParcels;
    this.packedBoxes = res.packedBoxes;
    this.packingBenchPotions = [];
    this.packingBenchPotionId = null;
    this.packingSealedFlashTimer = 1.05;
    this.world.syncPackingCrate([], true, reqCount);
    if (res.packedSlot === 'hand') {
      this.leftHandItem = 'parcel_box';
      this.equippedPotionId = null;
      this.equippedIngredientId = null;
    }
    this.syncActiveParcelVisual();
    this.audio.playBoxSeal();
    this.emitHud();
  }

  public setUiModalBlocked(blocked: boolean) {
    this.uiModalBlocked = blocked;
    if (blocked) {
      this.keysHeld.clear();
      this.resetTouchInputs();
      this.isDraggingLook = false;
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock?.();
      }
    }
  }

  private getLocalWakeBunkSlot(): WakeBunkSlot {
    if (isCoopWorldModeActive(this.coopStatus.phase) && this.coopStatus.role === 'guest') {
      return 'upper';
    }
    return 'lower';
  }

  private syncCoopBunkColliders(active: boolean): void {
    if (active === this.coopBunkCollidersActive) return;
    this.coopBunkCollidersActive = active;
    if (active) {
      for (const col of COOP_BUNK_COLLIDERS) {
        if (!this.colliders.includes(col)) {
          this.colliders.push(col);
        }
      }
    } else {
      for (const col of COOP_BUNK_COLLIDERS) {
        const idx = this.colliders.indexOf(col);
        if (idx >= 0) this.colliders.splice(idx, 1);
      }
    }
  }

  private sendCoopWorldSync(
    reason: 'periodic' | 'sleep_to_night' | 'advance_day' | 'join_sync'
  ): void {
    if (!this.coopManager?.isConnected()) return;
    const weather: CoopWeatherKind = this.weatherState.kind;
    this.coopManager.sendWorldSync({
      day: this.day,
      hourFloat: this.hourFloat,
      weather,
      rainIntensity: this.weatherState.rainIntensity,
      snowIntensity: this.weatherState.snowIntensity ?? 0,
      doorOpen: this.world.cabinDecor.isDoorOpen(),
      lampOn: this.cabinLampOn,
      reason,
    });
  }

  private handleRemoteCoopWorldSync(packet: CoopWorldSyncPacket): void {
    if (this.applyingRemoteWorldSync) return;
    this.applyingRemoteWorldSync = true;
    try {
      const prevDay = this.day;
      const wasNight = isNightPeriod(this.hourFloat);
      const dayChanged = packet.day !== prevDay;
      this.day = packet.day;
      this.hourFloat = packet.hourFloat;
      const nowNight = isNightPeriod(this.hourFloat);

      this.weatherState.kind = packet.weather;
      this.weatherState.rainIntensity = packet.rainIntensity;
      if (typeof packet.snowIntensity === 'number') {
        this.weatherState.snowIntensity = packet.snowIntensity;
      }
      if (typeof packet.doorOpen === 'boolean' && packet.doorOpen !== this.world.cabinDecor.isDoorOpen()) {
        this.world.cabinDecor.setDoorOpenImmediate(packet.doorOpen);
        syncCabinDoorCollider(this.cabinDoorCollider, packet.doorOpen ? 1 : 0);
      }
      if (typeof packet.lampOn === 'boolean') {
        this.cabinLampOn = packet.lampOn;
      }

      if (dayChanged) {
        syncTownRecipientsForDay(this.world.townResidents, this.day);
      }
      if (nowNight !== wasNight || packet.reason === 'sleep_to_night') {
        this.relocateCampfiresForNight();
        this.prevNightPeriodForCampfires = nowNight;
        this.syncOrderBoardVisual();
      }
      if (packet.reason === 'advance_day' && dayChanged) {
        this.placeBodyBesideBed();
        this.startWakeCutscene();
        this.setMode('playing');
        this.showToast(
          this.t(
            `Dia ${this.day}: o outro jogador avançou o dia!`,
            `Day ${this.day}: the other player started the next day!`
          )
        );
      } else if (packet.reason === 'sleep_to_night' && !wasNight && nowNight) {
        this.placeBodyBesideBed();
        this.startWakeCutscene();
        this.showToast(
          this.t(
            'Anoiteceu! O outro jogador descansou até a noite.',
            'Night fell! The other player rested until dusk.'
          )
        );
      }
      this.emitHud(true);
    } finally {
      this.applyingRemoteWorldSync = false;
    }
  }

  private handleRemoteCoopAction(packet: CoopActionEventPacket): void {
    switch (packet.action) {
      case 'squeeze_dragonfly_plush':
        this.world.cabinDecor.triggerPlushSqueeze();
        break;
      case 'squeeze_frog_plush':
        this.world.cabinDecor.triggerFrogPlushSqueeze();
        break;
      case 'pet_dragonfly':
        this.dragonflyPetAnimTimer = 0.75;
        this.world.triggerDragonflyPetVisual();
        break;
      case 'toggle_door': {
        const nextOpen =
          typeof packet.flag === 'boolean' ? packet.flag : !this.world.cabinDecor.isDoorOpen();
        if (nextOpen !== this.world.cabinDecor.isDoorOpen()) {
          this.world.cabinDecor.toggleDoor();
          syncCabinDoorCollider(this.cabinDoorCollider, this.world.cabinDecor.getDoorOpenProgress());
          this.audio.playCabinDoorToggle(nextOpen);
        }
        break;
      }
      case 'toggle_lamp':
        if (typeof packet.flag === 'boolean' && packet.flag !== this.cabinLampOn) {
          this.cabinLampOn = packet.flag;
          this.world.cabinDecor.triggerLampPull();
          this.audio.playLampCordPull(this.cabinLampOn);
        }
        break;
      case 'toggle_curtain':
        if (packet.targetId) {
          const isOpen = this.world.cabinDecor.toggleWindowCurtain(packet.targetId);
          if (isOpen !== null) this.audio.playCurtainSlide(isOpen);
        }
        break;
      case 'cutscene_wake':
        this.startWakeCutscene();
        break;
      default:
        break;
    }
    this.emitHud();
  }

  private ensureCoopManager(): CoopSessionManager {
    if (this.coopManager) return this.coopManager;
    this.coopManager = new CoopSessionManager({
      onStatusChange: (status) => {
        this.coopStatus = status;
        const coopActive = isCoopWorldModeActive(status.phase);
        this.world.setCoopWorldActive(coopActive);
        this.world.syncCoopRadioDeskProp(coopActive && !this.coopRadioOwned, this.coopRadioSignalState);
        this.syncCoopBunkColliders(coopActive);
        this.emitHud(true);
      },
      onPeerConnected: () => {
        // Send current colors immediately so a player joining later inherits them right away.
        this.coopManager?.sendAppearance(this.playerAppearance);
        if (this.coopStatus.role === 'host') {
          this.sendCoopWorldSync('join_sync');
          this.sendCoopEconomySync('join_sync');
        }
        if (this.coopRadioOwned && this.coopRadioStream) {
          this.coopManager?.startVoiceCall(this.coopRadioStream);
        }
        this.showToast(
          this.t(
            'Jogador 2 entrou na sala! [Enter] Chat · [N] Sinalizador',
            'Player 2 joined! [Enter] Chat · [N] Ping'
          )
        );
        this.emitHud(true);
      },
      onRemoteState: (packet) => {
        this.handleRemoteCoopPacket(packet);
      },
      onRemoteAppearance: (appearance) => {
        this.remoteAppearance = appearance;
        this.remoteProtagonist?.applyAppearance(appearance);
      },
      onRemoteWorldSync: (packet) => {
        this.handleRemoteCoopWorldSync(packet);
      },
      onRemoteEconomySync: (packet) => {
        this.handleRemoteCoopEconomySync(packet);
      },
      onRemoteAction: (packet) => {
        this.handleRemoteCoopAction(packet);
      },
      onRemoteChat: (packet) => {
        this.handleRemoteCoopChat(packet);
      },
      onRemotePing: (packet) => {
        this.handleRemoteCoopPing(packet);
      },
      onRemoteGiveItem: (packet) => {
        this.handleRemoteCoopGiveItem(packet);
      },
      onRemoteVoiceStream: (stream) => {
        this.coopRadioVoice.attachRemoteStream(stream);
      },
      onPeerDisconnected: () => {
        this.removeRemoteProtagonistFromScene();
        this.showToast(
          this.t(
            'O outro jogador saiu da sala.',
            'The other player left the room.'
          )
        );
        this.emitHud(true);
      },
      formatError: (code) => {
        switch (code) {
          case 'cdn_failed':
            return this.t(
              'Falha ao carregar serviço P2P.',
              'Failed to load P2P service.'
            );
          case 'room_not_found':
            return this.t(
              'Sala não encontrada. Confira o código.',
              'Room not found. Check the code.'
            );
          case 'id_taken':
            return this.t(
              'Código ocupado. Tente criar outra sala.',
              'Code in use. Try creating another room.'
            );
          case 'invalid_code':
            return this.t(
              'Digite um código válido (mín. 4 caracteres).',
              'Enter a valid code (min. 4 chars).'
            );
          default:
            return this.t(
              'Erro de conexão P2P.',
              'P2P connection error.'
            );
        }
      },
    });
    return this.coopManager;
  }

  public createCoopRoom(): void {
    void this.ensureCoopManager().createRoom();
  }

  public joinCoopRoom(code: string): void {
    void this.ensureCoopManager().joinRoom(code);
  }

  public leaveCoopRoom(): void {
    this.coopRadioVoice.detach();
    this.stopCoopRadioMicStream();
    this.coopRadioOwned = false;
    this.coopChatOpen = false;
    this.coopChatBubbles = [];
    this.coopChatHistory = [];
    this.coopPingActiveTimer = 0;
    this.world.syncCoopRadioDeskProp(false, 'strong');
    this.coopManager?.leaveRoom();
  }

  private sendCoopEconomySync(
    reason: NonNullable<CoopEconomySyncPacket['reason']>
  ): void {
    if (this.applyingRemoteEconomySync || !this.coopManager?.isConnected()) return;
    this.coopManager.sendEconomySync({
      barkCoins: this.barkCoins,
      score: this.score,
      completedDeliveriesCount: this.completedDeliveriesCount,
      dayDeliveriesCount: this.dayDeliveriesCount,
      nextOrderSequence: this.nextOrderSequence,
      deliveries: this.deliveries.map((d) => ({ ...d })),
      activeContractOrderId: this.activeContractOrderId,
      activeContractOrderIds: [...this.activeContractOrderIds],
      orderHistory: this.orderHistory.map((h) => ({ ...h })),
      townReputation: { ...this.townReputation },
      reason,
    });
  }

  private handleRemoteCoopEconomySync(packet: CoopEconomySyncPacket): void {
    if (this.applyingRemoteEconomySync) return;
    this.applyingRemoteEconomySync = true;
    try {
      const prevCoins = this.barkCoins;
      const prevDelivered = this.completedDeliveriesCount;
      this.barkCoins = packet.barkCoins;
      this.score = Math.max(this.score, packet.score);
      this.completedDeliveriesCount = packet.completedDeliveriesCount;
      this.dayDeliveriesCount = packet.dayDeliveriesCount;
      this.nextOrderSequence = Math.max(this.nextOrderSequence, packet.nextOrderSequence);
      this.deliveries = packet.deliveries.map((d) => ({ ...d }));
      this.activeContractOrderIds = [...packet.activeContractOrderIds];
      this.activeContractOrderId = packet.activeContractOrderId;
      this.orderHistory = packet.orderHistory.map((h) => ({ ...h }));
      this.townReputation = { ...packet.townReputation };

      this.syncDeliveryVisuals();
      syncTownVillagerOrders(this.world.townResidents, this.deliveries);
      this.syncOrderBoardVisual();
      this.notifyProgressChanged(false);

      if (packet.reason === 'delivery' && packet.completedDeliveriesCount > prevDelivered) {
        const diff = packet.barkCoins - prevCoins;
        this.audio.playDelivery();
        this.showToast(
          this.t(
            diff > 0
              ? `Entrega do parceiro concluída! +${diff} moedas compartilhadas.`
              : 'Entrega do parceiro concluída!',
            diff > 0
              ? `Partner completed a delivery! +${diff} shared coins.`
              : 'Partner completed a delivery!'
          )
        );
      } else if (packet.reason === 'order_change') {
        this.showToast(
          this.t('Pedidos atualizados pelo parceiro.', 'Orders updated by partner.')
        );
      }
      this.emitHud(true);
    } finally {
      this.applyingRemoteEconomySync = false;
    }
  }

  private pushCoopChatBubble(sender: 'self' | 'peer', text: string): void {
    const id = ++this.coopChatSeq;
    // Replace previous active bubble from the same sender so bubbles stay crisp
    this.coopChatBubbles = this.coopChatBubbles.filter((b) => b.sender !== sender);
    this.coopChatBubbles.push({ id, sender, text, timer: 5.8, maxTimer: 5.8 });
    this.coopChatHistory.push({ id, sender, text, timer: 14 });
    if (this.coopChatHistory.length > 3) {
      this.coopChatHistory.shift();
    }
  }

  public setCoopChatOpen(open: boolean): void {
    if (!this.coopManager?.isConnected()) {
      this.coopChatOpen = false;
      this.emitHud(true);
      return;
    }
    this.coopChatOpen = open;
    if (open) {
      this.keysHeld.clear();
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock?.();
      }
    }
    this.emitHud(true);
  }

  public sendCoopChatMessage(rawText: string): void {
    if (!this.coopManager?.isConnected()) {
      this.coopChatOpen = false;
      this.emitHud(true);
      return;
    }
    const sent = this.coopManager.sendChat(rawText);
    if (sent) {
      this.pushCoopChatBubble('self', sent.text);
      this.audio.playInteract();
    }
    this.coopChatOpen = false;
    this.emitHud(true);
  }

  private handleRemoteCoopChat(packet: CoopChatPacket): void {
    this.pushCoopChatBubble('peer', packet.text);
    this.coopRadioVoice.playChirp('tx');
    this.emitHud(true);
  }

  public triggerCoopPing(): void {
    if (!this.coopManager?.isConnected()) return;
    this.coopManager.sendPing(this.body.x, this.body.y, this.body.z);
    this.coopRadioVoice.playChirp('tx');
    this.showToast(this.t('Sinal enviado ao parceiro!', 'Ping sent to partner!'));
    this.emitHud(true);
  }

  private handleRemoteCoopPing(packet: CoopPingPacket): void {
    this.coopPingActiveTimer = 4.6;
    const dist = Math.hypot(packet.x - this.body.x, packet.z - this.body.z);
    this.coopRadioVoice.playChirp('connect');
    this.showToast(
      this.t(
        `Sinal do parceiro (${Math.round(dist)}m)!`,
        `Partner ping (${Math.round(dist)}m)!`
      )
    );
    this.emitHud(true);
  }

  private isPartnerWithinGiveRange(): boolean {
    if (!this.coopManager?.isConnected() || !this.remoteCurrentState) return false;
    const dist = Math.hypot(
      this.remoteCurrentState.x - this.body.x,
      this.remoteCurrentState.z - this.body.z
    );
    return dist <= 3.9;
  }

  private tryGiveHeldItemToPartner(): boolean {
    if (!this.isPartnerWithinGiveRange()) return false;
    if (this.leftHandItem === 'ingredient' && this.equippedIngredientId) {
      const id = this.equippedIngredientId;
      if ((this.ingredients[id] ?? 0) <= 0) return false;
      this.ingredients[id] -= 1;
      if (this.ingredients[id] <= 0) {
        this.equippedIngredientId = null;
        this.leftHandItem = 'none';
      }
      this.coopManager?.sendGiveItem({ kind: 'ingredient', ingredientId: id });
      this.syncBackpackContents();
      this.audio.playItemCollect('herb');
      this.showToast(this.t('Ingrediente entregue ao parceiro!', 'Ingredient handed to partner!'));
      this.emitHud(true);
      return true;
    }
    if (this.leftHandItem === 'potion' && this.equippedPotionId) {
      const id = this.equippedPotionId;
      if ((this.craftedPotions[id] ?? 0) <= 0) return false;
      this.craftedPotions[id] -= 1;
      if (this.craftedPotions[id] <= 0) {
        this.equippedPotionId = null;
        this.leftHandItem = 'none';
      }
      this.coopManager?.sendGiveItem({ kind: 'potion', potionId: id });
      this.syncEquippedPotion();
      this.syncBackpackContents();
      this.audio.playItemCollect('tool');
      this.showToast(this.t('Poção entregue ao parceiro!', 'Potion handed to partner!'));
      this.emitHud(true);
      return true;
    }
    return false;
  }

  private handleRemoteCoopGiveItem(packet: CoopGiveItemPacket): void {
    if (packet.kind === 'ingredient' && packet.ingredientId) {
      this.ingredients[packet.ingredientId] =
        (this.ingredients[packet.ingredientId] ?? 0) + 1;
      this.syncBackpackContents();
      this.audio.playItemCollect('herb');
      this.showToast(
        this.t('Você recebeu um ingrediente do parceiro!', 'Received an ingredient from partner!')
      );
      this.emitHud(true);
    } else if (packet.kind === 'potion' && packet.potionId) {
      this.craftedPotions[packet.potionId] =
        (this.craftedPotions[packet.potionId] ?? 0) + 1;
      this.syncBackpackContents();
      this.audio.playItemCollect('tool');
      this.showToast(
        this.t('Você recebeu uma poção do parceiro!', 'Received a potion from partner!')
      );
      this.emitHud(true);
    }
  }

  private stopCoopRadioMicStream(): void {
    if (this.coopRadioStream) {
      this.coopRadioStream.getTracks().forEach((tr) => tr.stop());
      this.coopRadioStream = null;
    }
    this.coopManager?.setLocalAudioStream(null);
  }

  public async toggleCoopRadioPickup(): Promise<void> {
    if (!this.coopManager?.isConnected() && !isCoopWorldModeActive(this.coopStatus.phase)) {
      return;
    }
    if (this.coopRadioOwned) {
      this.coopRadioOwned = false;
      this.coopRadioMuted = false;
      this.coopManager?.stopVoiceCall();
      this.coopRadioVoice.detach();
      this.stopCoopRadioMicStream();
      this.world.syncCoopRadioDeskProp(true, this.coopRadioSignalState);
      this.audio.playInteract();
      this.showToast(this.t('Rádio devolvido à mesa.', 'Radio placed back on desk.'));
      this.emitHud(true);
      return;
    }

    this.coopRadioOwned = true;
    this.coopRadioMuted = false;
    this.world.syncCoopRadioDeskProp(false, this.coopRadioSignalState);
    this.coopRadioVoice.playChirp('connect');

    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        this.coopRadioStream = stream;
        this.coopManager?.startVoiceCall(stream);
        this.showToast(
          this.t(
            'Rádio ativado! [U] Mutar microfone',
            'Radio active! [U] Mute mic'
          )
        );
      } catch {
        this.showToast(
          this.t(
            'Rádio em modo escuta (microfone negado).',
            'Radio listening only (microphone denied).'
          )
        );
      }
    } else {
      this.showToast(
        this.t('Rádio ativado (sem microfone disponível).', 'Radio active (no microphone found).')
      );
    }
    this.emitHud(true);
  }

  public toggleCoopRadioMute(): void {
    if (!this.coopRadioOwned) return;
    this.coopRadioMuted = !this.coopRadioMuted;
    if (this.coopRadioStream) {
      this.coopRadioStream.getAudioTracks().forEach((tr) => {
        tr.enabled = !this.coopRadioMuted;
      });
    }
    this.coopRadioVoice.playChirp('tx');
    this.showToast(
      this.coopRadioMuted
        ? this.t('Microfone do rádio mutado.', 'Radio mic muted.')
        : this.t('Microfone do rádio ligado.', 'Radio mic live.')
    );
    this.emitHud(true);
  }

  private projectWorldPointToHud(
    worldX: number,
    worldY: number,
    worldZ: number,
    clampToEdge: boolean
  ): { x: number; y: number; offScreen: boolean } | null {
    this._coopProjVec.set(worldX, worldY, worldZ);
    const camDirX = -Math.sin(this.body.yaw);
    const camDirZ = -Math.cos(this.body.yaw);
    const toX = worldX - this.camera.position.x;
    const toZ = worldZ - this.camera.position.z;
    const inFront = toX * camDirX + toZ * camDirZ > 0.05;

    this._coopProjVec.project(this.camera);
    let sx = (this._coopProjVec.x * 0.5 + 0.5) * 100;
    let sy = (-this._coopProjVec.y * 0.5 + 0.5) * 100;
    let offScreen = !inFront || sx < 4 || sx > 96 || sy < 6 || sy > 90;

    if (!clampToEdge && (!inFront || this._coopProjVec.z > 1)) {
      return null;
    }
    if (!inFront) {
      sx = 100 - sx;
      sy = 84;
    }
    if (clampToEdge) {
      sx = Math.max(5, Math.min(95, sx));
      sy = Math.max(8, Math.min(86, sy));
    }
    return { x: sx, y: sy, offScreen };
  }

  private buildCoopHudSnapshot(): CoopStatusSnapshot {
    const base: CoopStatusSnapshot = {
      ...this.coopStatus,
      radioOwned: this.coopRadioOwned,
      radioMuted: this.coopRadioMuted,
      radioSignalState: this.coopRadioSignalState,
      radioSignal: this.coopRadioSignal,
      chatOpen: this.coopChatOpen,
      partnerMarker: null,
      chatBubbles: [],
      chatHistory: [],
    };
    if (!this.coopManager?.isConnected()) return base;

    if (this.remoteCurrentState) {
      const dist = Math.hypot(
        this.remoteCurrentState.x - this.body.x,
        this.remoteCurrentState.z - this.body.z
      );
      if (dist >= 5.5 || this.coopPingActiveTimer > 0) {
        const pt = this.projectWorldPointToHud(
          this.remoteCurrentState.x,
          this.remoteCurrentState.y + 1.25,
          this.remoteCurrentState.z,
          true
        );
        if (pt) {
          base.partnerMarker = {
            visible: true,
            screenX: pt.x,
            screenY: pt.y,
            distanceMeters: Math.round(dist),
            offScreen: pt.offScreen,
            pingActive: this.coopPingActiveTimer > 0,
          };
        }
      }
    }

    const bubbles: NonNullable<CoopStatusSnapshot['chatBubbles']> = [];
    for (const b of this.coopChatBubbles) {
      const opacity = Math.min(1, b.timer / 1.1);
      if (b.sender === 'peer' && this.remoteCurrentState) {
        const pt = this.projectWorldPointToHud(
          this.remoteCurrentState.x,
          this.remoteCurrentState.y + 1.88,
          this.remoteCurrentState.z,
          true
        );
        if (pt) {
          bubbles.push({
            id: b.id,
            sender: 'peer',
            text: b.text,
            screenX: pt.x,
            screenY: Math.max(8, pt.y),
            opacity,
          });
        }
      } else if (b.sender === 'self') {
        const pt = this.isThirdPersonCameraActive()
          ? this.projectWorldPointToHud(
              this.protagonist.group.position.x,
              this.protagonist.group.position.y + 1.88,
              this.protagonist.group.position.z,
              true
            )
          : { x: 50, y: 18, offScreen: false };
        if (pt) {
          bubbles.push({
            id: b.id,
            sender: 'self',
            text: b.text,
            screenX: pt.x,
            screenY: Math.max(8, pt.y),
            opacity,
          });
        }
      }
    }
    base.chatBubbles = bubbles;
    base.chatHistory = this.coopChatHistory.map((h) => ({
      id: h.id,
      sender: h.sender,
      text: h.text,
      opacity: Math.min(1, h.timer / 2.5),
    }));
    return base;
  }

  public setPlayerHatColor(hatColor: HatColorId): void {
    if (!isValidHatColorId(hatColor) || this.playerAppearance.hatColor === hatColor) return;
    this.playerAppearance = { ...this.playerAppearance, hatColor };
    saveStoredPlayerAppearance(this.playerAppearance);
    this.protagonist.applyAppearance(this.playerAppearance);
    this.coopManager?.sendAppearance(this.playerAppearance);
    this.audio.playInteract();
    this.emitHud(true);
  }

  public setPlayerBodyColor(bodyColor: BodyColorId): void {
    if (!isValidBodyColorId(bodyColor) || this.playerAppearance.bodyColor === bodyColor) return;
    this.playerAppearance = { ...this.playerAppearance, bodyColor };
    saveStoredPlayerAppearance(this.playerAppearance);
    this.protagonist.applyAppearance(this.playerAppearance);
    this.coopManager?.sendAppearance(this.playerAppearance);
    this.audio.playInteract();
    this.emitHud(true);
  }

  private handleRemoteCoopPacket(packet: CoopPlayerStatePacket): void {
    this.remoteTargetState = packet;
    if (!this.remoteCurrentState) {
      this.remoteCurrentState = { ...packet };
    }
    if (packet.hatColor && packet.bodyColor) {
      this.remoteAppearance = {
        hatColor: packet.hatColor,
        bodyColor: packet.bodyColor,
      };
    }
    if (!this.remoteProtagonist) {
      this.remoteProtagonist = buildProtagonistModel(this.materials, 'coop_peer');
      this.remoteProtagonist.group.name = 'coop_remote_protagonist';
      this.remoteProtagonist.setFirstPersonVisibility(false);
      this.remoteProtagonist.setFirstPersonViewOffsets(false);
    }
    this.remoteProtagonist.applyAppearance(this.remoteAppearance);
    if (!this.remoteProtagonist.group.parent) {
      this.remoteProtagonist.group.position.set(packet.x, packet.y, packet.z);
      this.remoteProtagonist.group.rotation.set(0, packet.yaw, 0);
      this.remoteProtagonist.group.visible = true;
      this.scene.add(this.remoteProtagonist.group);
    }
  }

  private removeRemoteProtagonistFromScene(): void {
    this.remoteTargetState = null;
    this.remoteCurrentState = null;
    this.remoteAppearance = createDefaultPlayerAppearance();
    if (this.remoteProtagonist) {
      this.remoteProtagonist.applyAppearance(this.remoteAppearance);
      this.remoteProtagonist.group.visible = false;
      if (this.remoteProtagonist.group.parent) {
        this.scene.remove(this.remoteProtagonist.group);
      }
    }
  }

  private stepCoopSync(dt: number): void {
    const mgr = this.coopManager;
    if (!mgr) return;

    if (this.coopPingActiveTimer > 0) {
      this.coopPingActiveTimer = Math.max(0, this.coopPingActiveTimer - dt);
    }
    for (let i = this.coopChatBubbles.length - 1; i >= 0; i--) {
      this.coopChatBubbles[i].timer -= dt;
      if (this.coopChatBubbles[i].timer <= 0) this.coopChatBubbles.splice(i, 1);
    }
    for (let i = this.coopChatHistory.length - 1; i >= 0; i--) {
      this.coopChatHistory[i].timer -= dt;
      if (this.coopChatHistory[i].timer <= 0) this.coopChatHistory.splice(i, 1);
    }

    if (mgr.isConnected() && this.remoteCurrentState) {
      const link = computeCoopRadioLink(
        this.body.x,
        this.body.z,
        this.remoteCurrentState.x,
        this.remoteCurrentState.z
      );
      this.coopRadioSignalState = link.state;
      this.coopRadioSignal = link.signal;
      this.coopRadioVoice.updateLink(link, this.coopRadioOwned);
      if (!this.coopRadioOwned && isCoopWorldModeActive(this.coopStatus.phase)) {
        this.world.syncCoopRadioDeskProp(true, link.state);
      }
      if (this.coopChatBubbles.length > 0 || this.coopPingActiveTimer > 0 || this.coopRadioOwned) {
        this.coopHudRefreshTimer += dt;
        if (this.coopHudRefreshTimer >= 0.08) {
          this.coopHudRefreshTimer = 0;
          this.emitHud();
        }
      }
    }

    if (this.mode === 'playing' && mgr.isConnected() && this.coopStatus.role === 'host') {
      this.coopWorldSyncTimer += dt;
      if (this.coopWorldSyncTimer >= 2.2) {
        this.coopWorldSyncTimer = 0;
        this.sendCoopWorldSync('periodic');
      }
    }

    if (this.mode === 'playing' && mgr.canSendNow(dt)) {
      const heldState = this.getActiveProtagonistHeldItemState(this.protagonistHeldItemState);
      const isRidingFrogNet = this.body.isMounted && this.activeMountKind === 'giant_frog';
      const frogBobNet = isRidingFrogNet ? this.world.giantFrog.bodyPivot.position.y - 0.72 : 0;
      const dragonflyHoverNet =
        this.body.isMounted && !isRidingFrogNet
          ? this.world.dragonflyGroup.position.y - (this.body.y + 0.08)
          : 0;
      const seatFwdNet = this.body.isMounted ? (isRidingFrogNet ? 0.05 : 0.12) : 0;
      const avatarXNet = this.body.x - Math.sin(this.body.yaw) * seatFwdNet;
      const avatarZNet = this.body.z - Math.cos(this.body.yaw) * seatFwdNet;
      const avatarY = this.body.isMounted
        ? isRidingFrogNet
          ? this.body.y + GIANT_FROG_RIDER_SEAT_Y_OFFSET + frogBobNet
          : this.body.y + 0.44 + dragonflyHoverNet
        : this.body.y + this.cabinFloorCamLift;
      const horizSpeed = Math.hypot(this.body.vx, this.body.vz);
      const isCrouch = Boolean(this.body.isCrouching && !this.body.isMounted);
      const isSprint = !isCrouch && horizSpeed > WALK_SPEED * 1.18;

      const activeMountPos =
        this.activeMountKind === 'dragonfly'
          ? this.world.dragonflyGroup.position
          : this.activeMountKind === 'giant_frog'
          ? this.world.giantFrog.group.position
          : null;
      const activeMountYaw =
        this.activeMountKind === 'dragonfly'
          ? this.world.dragonflyGroup.rotation.y
          : this.activeMountKind === 'giant_frog'
          ? this.world.giantFrog.group.rotation.y
          : 0;

      mgr.sendState({
        v: 1,
        x: avatarXNet,
        y: avatarY,
        z: avatarZNet,
        yaw: this.body.yaw,
        headPitch: this.body.pitch,
        raincoat: this.wearingRaincoat,
        mushroomCoat: this.wearingMushroomCoat,
        heldItem: heldState.kind,
        potionId: heldState.potionId ?? null,
        ingredientId: heldState.ingredientId ?? null,
        bucketWater: Boolean(heldState.waterBucketHasWater),
        canWater: heldState.wateringCanWater ?? 0,
        walkDist: this.body.walkDistance,
        speed: horizSpeed,
        sprint: isSprint,
        crouch: isCrouch,
        crouchAmt: this.body.isMounted ? 0 : this.crouchProgress,
        grounded: this.body.grounded || this.body.isMounted,
        vy: this.body.isMounted ? 0 : this.body.vy,
        mounted: this.body.isMounted,
        mountKind: this.body.isMounted ? this.activeMountKind : 'none',
        mountX: activeMountPos ? activeMountPos.x : undefined,
        mountY: activeMountPos ? activeMountPos.y : undefined,
        mountZ: activeMountPos ? activeMountPos.z : undefined,
        mountYaw: activeMountPos ? activeMountYaw : undefined,
        backpackOpen: this.backpackPhase !== 'closed',
        mirrorOpen: this.mirrorFocusPhase !== 'idle',
        sleeping: this.wakeCutscene.active && this.wakeCutscene.phase === 'sleeping',
      });
    }

    if (
      !this.remoteProtagonist ||
      !this.remoteTargetState ||
      !this.remoteCurrentState ||
      !mgr.isConnected()
    ) {
      return;
    }

    const turnDelta = lerpRemotePlayerState(this.remoteCurrentState, this.remoteTargetState, dt);
    const rs = this.remoteCurrentState;

    const dx = rs.x - this.body.x;
    const dz = rs.z - this.body.z;
    const visibleDist = Math.max(95, this.fog.far + 18);
    if (dx * dx + dz * dz > visibleDist * visibleDist) {
      this.remoteProtagonist.group.visible = false;
      return;
    }

    this.remoteProtagonist.group.visible = true;
    this.remoteProtagonist.group.position.set(rs.x, rs.y, rs.z);
    this.remoteProtagonist.group.rotation.set(0, rs.yaw, 0);
    this.remoteProtagonist.syncEquipment(rs.raincoat, rs.mushroomCoat);

    this.remoteHeldItemState.kind = rs.heldItem;
    this.remoteHeldItemState.potionId = rs.potionId;
    this.remoteHeldItemState.ingredientId = rs.ingredientId;
    this.remoteHeldItemState.waterBucketHasWater = rs.bucketWater;
    this.remoteHeldItemState.wateringCanWater = rs.canWater;
    this.remoteProtagonist.syncHeldItem(this.remoteHeldItemState);

    const remoteMountKindForPose = rs.mountKind ?? (rs.mounted ? 'dragonfly' : 'none');
    this.remoteProtagonist.updatePose({
      elapsed: this.elapsed,
      walkDistance: rs.walkDist,
      horizontalSpeed: rs.speed,
      sprinting: rs.sprint,
      crouching: rs.crouch,
      crouchAmount: rs.mounted ? 0 : rs.crouchAmt,
      wearingCoat: rs.raincoat || rs.mushroomCoat,
      turnDeltaYaw: turnDelta * 1.5,
      grounded: rs.grounded || rs.mounted,
      verticalVelocity: rs.mounted ? 0 : rs.vy,
      mounted: rs.mounted,
      mountKind: rs.mounted ? remoteMountKindForPose : 'none',
      heldItem: rs.heldItem,
    });
    this.remoteProtagonist.headGroup.rotation.x += rs.headPitch * 0.45;
    if (rs.backpackOpen) {
      this.remoteProtagonist.headGroup.rotation.x = Math.min(this.remoteProtagonist.headGroup.rotation.x, -0.35);
    }
    if (rs.sleeping) {
      this.remoteProtagonist.group.rotation.x = -Math.PI * 0.42;
    } else {
      this.remoteProtagonist.group.rotation.x = 0;
    }

    // Mirror remote player's active mount position/rotation/animation cleanly (if not locally ridden)
    const remoteMountKind = rs.mountKind ?? (rs.mounted ? 'dragonfly' : 'none');
    if (
      remoteMountKind === 'dragonfly' &&
      !(this.body.isMounted && this.activeMountKind === 'dragonfly') &&
      typeof rs.mountX === 'number' &&
      typeof rs.mountY === 'number' &&
      typeof rs.mountZ === 'number'
    ) {
      this.world.dragonflyGroup.visible = true;
      this.world.dragonflyGroup.position.set(rs.mountX, rs.mountY, rs.mountZ);
      this.world.dragonflyGroup.rotation.order = 'YXZ';
      this.world.dragonflyGroup.rotation.set(0, rs.mountYaw ?? rs.yaw + Math.PI, 0);
      this.dragonflyParkBaseY = rs.mountY;
      this.setDragonflyInteractablePos(rs.mountX, rs.mountY, rs.mountZ);
    } else if (
      remoteMountKind === 'giant_frog' &&
      !(this.body.isMounted && this.activeMountKind === 'giant_frog') &&
      typeof rs.mountX === 'number' &&
      typeof rs.mountY === 'number' &&
      typeof rs.mountZ === 'number'
    ) {
      this.world.giantFrog.group.visible = true;
      this.world.giantFrog.group.position.set(rs.mountX, rs.mountY, rs.mountZ);
      this.world.giantFrog.group.rotation.order = 'YXZ';
      this.world.giantFrog.group.rotation.set(0, rs.mountYaw ?? rs.yaw + Math.PI, 0);
      this.world.giantFrog.applyPose(
        computeGiantFrogAnimPose(this.elapsed, rs.walkDist, rs.speed, true, !rs.grounded, rs.vy)
      );
      this.giantFrogParkBaseY = rs.mountY;
      this.setGiantFrogInteractablePos(rs.mountX, rs.mountY + 0.85, rs.mountZ);
    }
  }

  public setProgressPersistHandler(
    cb: ((progress: SerializableGameProgress, immediate?: boolean) => void) | null
  ) {
    this.onProgressPersist = cb;
  }

  public setAchievementsPersistHandler(
    cb: ((state: AchievementAccountState, immediate?: boolean) => void) | null
  ) {
    this.onAchievementsPersist = cb;
  }

  public exportAchievementsState(): AchievementAccountState {
    return {
      unlockedIds: [...this.achievementState.unlockedIds],
      unlockedAt: { ...this.achievementState.unlockedAt },
      stats: {
        ...this.achievementState.stats,
        visitedTowns: [...this.achievementState.stats.visitedTowns],
        capturedSpecies: [...this.achievementState.stats.capturedSpecies],
        discoveredRecipes: [...this.achievementState.stats.discoveredRecipes],
        discoveredIngredients: [...this.achievementState.stats.discoveredIngredients],
      },
    };
  }

  public applyAchievementsState(raw: AchievementAccountState | null) {
    this.achievementState = sanitizeAchievementState(raw ?? createInitialAchievementState());
    this.recentBadgeUnlock = null;
    this.recentBadgeTimer = 0;
    this.emitHud();
  }

  private recordAchievementUpdate(
    mutator: (stats: AchievementStats) => boolean,
    immediate = false
  ): boolean {
    const candidate: AchievementAccountState = {
      unlockedIds: [...this.achievementState.unlockedIds],
      unlockedAt: { ...this.achievementState.unlockedAt },
      stats: {
        ...this.achievementState.stats,
        visitedTowns: [...this.achievementState.stats.visitedTowns],
        capturedSpecies: [...this.achievementState.stats.capturedSpecies],
        discoveredRecipes: [...this.achievementState.stats.discoveredRecipes],
        discoveredIngredients: [...this.achievementState.stats.discoveredIngredients],
      },
    };
    const changed = mutator(candidate.stats);
    if (!changed) return false;

    const evaluated = evaluateAchievementUnlocks(candidate);
    this.achievementState = evaluated.state;

    if (evaluated.newlyUnlocked.length > 0) {
      const newest = evaluated.newlyUnlocked[evaluated.newlyUnlocked.length - 1];
      const badgeCopy = getBadgeCopy(newest.id, this.settings.language, newest);
      this.recentBadgeSeq += 1;
      this.recentBadgeUnlock = {
        id: newest.id,
        title: badgeCopy.title,
        accentHex: newest.accentHex,
        unlockSeq: this.recentBadgeSeq,
      };
      this.recentBadgeTimer = 4.6;
      this.audio.playBadgeUnlock();
    }

    this.onAchievementsPersist?.(
      this.exportAchievementsState(),
      immediate || evaluated.newlyUnlocked.length > 0
    );
    return true;
  }

  private notifyProgressChanged(immediate = false) {
    if (!this.onProgressPersist) return;
    this.onProgressPersist(this.exportAccountProgress(), immediate);
  }

  public exportAccountProgress(): SerializableGameProgress {
    return {
      day: this.day,
      hourFloat: Number(this.hourFloat.toFixed(3)),
      score: Math.max(0, Math.round(this.score)),
      bestScore: Math.max(Math.round(this.bestScore), Math.round(this.score)),
      barkCoins: Math.max(0, Math.round(this.barkCoins)),
      upgrades: { ...this.upgrades },
      consumables: { ...this.consumables },
      oilFlasks: this.oilFlasks,
      potionsCarried: this.potionsCarried,
      hasWateringCan: this.hasWateringCan,
      hasRecipeBook: this.hasRecipeBook,
      hasRaincoat: this.hasRaincoat,
      wearingRaincoat: this.hasRaincoat && this.wearingRaincoat,
      coldState: { ...this.coldState },
      sneezeCooldown: Number(Math.max(0, this.sneezeCooldown).toFixed(2)),
      emptyFlasks: this.emptyFlasks,
      completedDeliveriesCount: this.completedDeliveriesCount,
      tutorialCompleted: this.tutorialCompleted,
      tutorialReturnedToCabin: this.tutorialReturnedToCabin,
      activeContractOrderId: this.activeContractOrderId,
      activeContractOrderIds: [...this.activeContractOrderIds],
      carriedParcels: this.carriedParcels.map((p) => ({ ...p })),
      nextOrderSequence: this.nextOrderSequence,
      deliveries: this.deliveries.map((d) => ({ ...d })),
      ingredients: { ...this.ingredients },
      seeds: { ...this.seeds },
      craftedPotions: { ...this.craftedPotions },
      shelfSlots: [...this.shelfSlots],
      packedBoxes: { ...this.packedBoxes },
      gardenBeds: this.gardenBeds.map((b) => ({ ...b })),
      cauldronIngredients: [...this.cauldronIngredients],
      discoveredIngredients: [...this.discoveredIngredients],
      discoveredRecipes: [...this.discoveredRecipes],
      packingBenchPotionId: this.packingBenchPotionId,
      packingBenchPotions: [...this.packingBenchPotions],
      cabinOilCharges: this.cabinOilCharges,
      carryingPurchasedOilBarrel: this.carryingPurchasedOilBarrel,
      stealthAnimalHintShown: this.stealthAnimalHintShown,
      settings: { ...this.settings },
      bestiary: {
        unlocked: this.hasBestiaryKit,
        cameraUnlocked: this.hasPolaroidCamera,
        discoveredIds: [...this.bestiaryDiscoveredIds],
        lastPage: this.bestiaryLastSpread,
        filmRemaining: this.polaroidFilmRemaining,
        filmHintShown: this.polaroidFilmHintShown,
        photoMemos: sanitizePolaroidMemosMap(this.polaroidMemos),
        hasMushroomCoat: this.hasMushroomCoat,
        wearingMushroomCoat:
          this.hasMushroomCoat && !this.wearingRaincoat && this.wearingMushroomCoat,
        dragonflyCare: { ...this.dragonflyCare },
        cabinFireState: {
          ...this.cabinFireState,
          harvestedStickIds: [...this.cabinFireState.harvestedStickIds],
        },
        townReputation: { ...this.townReputation },
        orderHistory: this.orderHistory.map((h) => ({ ...h })),
        tutorialProgress: {
          completedDays: [...this.tutorialProgress.completedDays],
          flags: { ...this.tutorialProgress.flags },
          lastRewardDay: this.tutorialProgress.lastRewardDay,
        },
        narrativeCutscenes: { ...this.narrativeCutscenesSeen },
        monsterPhotosTaken: this.monsterPhotosTaken,
      },
    };
  }

  public applySavedProgress(
    raw: SerializableGameProgress,
    options?: { enterGame?: boolean; toast?: string }
  ) {
    this.cancelWakeCutscene();
    this.resetTransientNarrativeCutscenes();
    this.hardNightTracker = createInitialHardNightTracker();
    const snap = sanitizeSerializableProgress(raw);
    if (!snap) return;

    this.narrativeCutscenesSeen = sanitizeNarrativeCutsceneFlags(
      snap.bestiary?.narrativeCutscenes
    );
    this.monsterPhotosTaken =
      typeof snap.bestiary?.monsterPhotosTaken === 'number' &&
      Number.isFinite(snap.bestiary.monsterPhotosTaken)
        ? Math.max(0, Math.floor(snap.bestiary.monsterPhotosTaken))
        : 0;

    this.day = snap.day;
    syncTownRecipientsForDay(this.world.townResidents, this.day);
    this.score = snap.score;
    this.bestScore = Math.max(this.bestScore, snap.bestScore);
    try {
      localStorage.setItem(BEST_SCORE_KEY, String(this.bestScore));
    } catch {
      // ignore
    }
    this.barkCoins = snap.barkCoins;
    this.upgrades = { ...snap.upgrades };
    this.consumables = { ...snap.consumables };
    this.oilFlasks = snap.oilFlasks;
    this.potionsCarried = snap.potionsCarried;
    this.hasWateringCan = snap.hasWateringCan;
    this.hasBestiaryKit = Boolean(snap.bestiary?.unlocked);
    this.hasPolaroidCamera =
      snap.bestiary?.cameraUnlocked !== undefined
        ? Boolean(snap.bestiary.cameraUnlocked)
        : Boolean(snap.bestiary?.unlocked);
    this.hasRecipeBook = Boolean(snap.hasRecipeBook);
    this.bestiaryDiscoveredIds = snap.bestiary ? [...snap.bestiary.discoveredIds] : [];
    this.bestiaryLastSpread = snap.bestiary ? clampBestiarySpread(snap.bestiary.lastPage) : 0;
    this.polaroidFilmRemaining =
      typeof snap.bestiary?.filmRemaining === 'number'
        ? Math.max(0, Math.min(POLAROID_FILM_CAPACITY, Math.floor(snap.bestiary.filmRemaining)))
        : POLAROID_FILM_CAPACITY;
    this.polaroidFilmHintShown = Boolean(snap.bestiary?.filmHintShown);
    this.polaroidFilmHintText = null;
    this.polaroidFilmHintTimer = 0;
    this.polaroidReloadTimer = 0;
    this.viewmodel.setPolaroidFilmStatus(this.polaroidFilmRemaining, POLAROID_FILM_CAPACITY);
    this.polaroidMemos = snap.bestiary?.photoMemos
      ? sanitizePolaroidMemosMap(snap.bestiary.photoMemos)
      : {};
    savePolaroidMemosCache(this.polaroidMemos);
    this.dragonflyCare = resetWellBucketForNewDay(
      sanitizeDragonflyCareState(snap.bestiary?.dragonflyCare)
    );
    this.world.syncWaterWell(this.dragonflyCare.wellBucketState);
    this.cabinFireState = snap.bestiary?.cabinFireState
      ? sanitizeCabinFireState(snap.bestiary.cabinFireState)
      : createInitialCabinFireState();
    this.townReputation = sanitizeTownReputation(snap.bestiary?.townReputation);
    this.orderHistory = sanitizeOrderHistory(snap.bestiary?.orderHistory);
    this.activeOrderStampEvent = null;
    this.pendingPostWakeStampEvent = null;
    this.orderStampQueue = [];
    this.processedOrderStampIds.clear();
    this.crystalFocusPhase = 'idle';
    this.crystalFocusProgress = 0;
    this.crystalScreenBounds = [];
    if (this.mirrorFocusPhase !== 'idle' && Math.abs(this.camera.fov - 70) > 0.01) {
      this.camera.fov = 70;
      this.camera.updateProjectionMatrix();
    }
    this.mirrorFocusPhase = 'idle';
    this.mirrorFocusProgress = 0;
    this.mirrorSpinOffset = 0;
    this.mirrorCrouchPreview = false;
    this.mirrorCrouchProgress = 0;
    this.mirrorWalkDistance = 0;
    this.mirrorWalkSpeed = 0;
    this.mirrorJumpY = 0;
    this.mirrorJumpVy = 0;
    this.mirrorJumpGrounded = true;
    this.protagonistJumpPrepTimer = 0;
    this.protagonistLandingImpact = 0;
    this.prevProtagonistGrounded = true;
    this.prevProtagonistAirVy = 0;
    this.syncTownCrystalsVisual();
    this.cabinColdToastCooldown = 0;
    this.activeGalleryPinId = null;
    this.hydrateBestiaryPhotoImages();
    this.hasRaincoat = snap.hasRaincoat;
    this.wearingRaincoat = snap.hasRaincoat && snap.wearingRaincoat;
    this.hasMushroomCoat = Boolean(snap.bestiary?.hasMushroomCoat);
    this.wearingMushroomCoat =
      this.hasMushroomCoat &&
      !this.wearingRaincoat &&
      Boolean(snap.bestiary?.wearingMushroomCoat);
    this.coatEquipAnimTimer = 0;
    this.soakedIntensity = 0;
    this.coldState = { ...snap.coldState };
    this.syncEffectiveColdCaps(true);
    this.syncCabinFireVisuals();
    this.sneezeCooldown =
      this.coldState.hasCold && snap.sneezeCooldown <= 0
        ? rollNextSneezeDelay()
        : snap.sneezeCooldown;
    this.sneezeAnimTimer = 0;
    this.persistColdState();
    this.persistRaincoatState();
    this.persistMushroomCoatState();
    this.emptyFlasks = snap.emptyFlasks;
    this.completedDeliveriesCount = snap.completedDeliveriesCount;
    this.tutorialCompleted = snap.tutorialCompleted;
    this.tutorialReturnedToCabin = snap.tutorialReturnedToCabin;
    this.tutorialRewardGranted = false;
    this.lastTutorialDayRewardText = null;
    this.tutorialProgress = sanitizeTutorialProgress(snap.bestiary?.tutorialProgress, {
      day: snap.day,
      tutorialCompleted: snap.tutorialCompleted,
    });
    this.stealthAnimalHintShown = Boolean(snap.stealthAnimalHintShown);
    this.ingredients = { ...snap.ingredients };
    this.seeds = { ...snap.seeds };
    this.craftedPotions = { ...snap.craftedPotions };
    this.shelfSlots = [...snap.shelfSlots];
    this.packedBoxes = { ...snap.packedBoxes };
    this.gardenBeds = snap.gardenBeds.map((b) => ({ ...b }));
    this.cauldronIngredients = [...snap.cauldronIngredients];
    this.discoveredIngredients = new Set<IngredientId>(snap.discoveredIngredients);
    this.discoveredRecipes = new Set<RecipeId>(snap.discoveredRecipes);
    this.packingBenchPotions = snap.packingBenchPotions
      ? [...snap.packingBenchPotions]
      : snap.packingBenchPotionId
      ? [snap.packingBenchPotionId]
      : [];
    this.packingBenchPotionId = this.packingBenchPotions[0] ?? null;
    this.packingSealedFlashTimer = 0;
    this.cabinOilCharges = snap.cabinOilCharges;
    this.carryingPurchasedOilBarrel = snap.carryingPurchasedOilBarrel;
    const storedLangExplicit = hasStoredLanguage();
    const resolvedLanguage = storedLangExplicit
      ? loadStoredLanguage()
      : snap.settings.language;
    const storedBottomHintsExplicit = hasStoredBottomHudHints();
    const resolvedBottomHints = storedBottomHintsExplicit
      ? loadStoredBottomHudHints()
      : snap.settings.bottomHudHintsEnabled;
    let storedQualityExplicit = false;
    try {
      storedQualityExplicit =
        typeof localStorage !== 'undefined' && localStorage.getItem(GRAPHICS_QUALITY_KEY) !== null;
    } catch {
      storedQualityExplicit = false;
    }
    const resolvedGraphicsQuality: GraphicsQualityMode = storedQualityExplicit
      ? loadStoredGraphicsQuality()
      : isValidGraphicsQuality(snap.settings.graphicsQuality)
      ? snap.settings.graphicsQuality
      : 'high';
    this.settings = {
      ...snap.settings,
      bottomHudHintsEnabled: resolvedBottomHints,
      language: resolvedLanguage,
      graphicsQuality: resolvedGraphicsQuality,
    };
    if (!storedLangExplicit) {
      saveStoredLanguage(resolvedLanguage);
    }
    if (!storedBottomHintsExplicit) {
      saveStoredBottomHudHints(resolvedBottomHints);
    }
    if (!storedQualityExplicit) {
      saveStoredGraphicsQuality(resolvedGraphicsQuality);
    }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = this.settings.language === 'en' ? 'en' : 'pt-BR';
    }
    this.viewmodel.setLanguage(this.settings.language);
    this.audio.setMuted(this.settings.muted);
    this.audio.setVolumeSettings({
      masterVolume: this.settings.masterVolume,
      sfxVolume: this.settings.sfxVolume,
      ambienceVolume: this.settings.ambienceVolume,
      voicesVolume: this.settings.voicesVolume,
    });
    this.persistAudioSettings();
    const jitterVal = this.settings.ps1JitterEnabled ? 1.0 : 0.0;
    this.ps1Uniforms.uPs1Jitter.value = jitterVal;
    this.viewmodel.uniforms.uPs1Jitter.value = jitterVal;
    this.ps1Uniforms.uMaxWorldLights.value =
      GRAPHICS_QUALITY_PRESETS[resolvedGraphicsQuality].maxWorldLights;
    this.handleResize();

    this.resetForNewDay(false, true);
    this.prewarmBookCaches();

    // Restore exact saved hour, coat wear, deliveries, and active contracts without overwriting them
    this.hourFloat = snap.hourFloat;
    this._fogInitialized = false;
    this.wearingRaincoat = snap.hasRaincoat && snap.wearingRaincoat;
    this.wearingMushroomCoat =
      this.hasMushroomCoat &&
      !this.wearingRaincoat &&
      Boolean(snap.bestiary?.wearingMushroomCoat);
    this.persistRaincoatState();
    this.persistMushroomCoatState();
    this.syncBackpackContents();
    this.activeContractOrderIds = snap.activeContractOrderIds
      ? [...snap.activeContractOrderIds]
      : snap.activeContractOrderId
      ? [snap.activeContractOrderId]
      : [];
    this.activeContractOrderId = this.activeContractOrderIds[0] ?? null;
    this.carriedParcels = snap.carriedParcels
      ? snap.carriedParcels.map((p) => ({ ...p }))
      : [];
    const savedSeq =
      snap.nextOrderSequence ??
      Math.max(4, snap.deliveries.reduce((m, d) => Math.max(m, d.orderNumber), 0) + 1);
    const stocked = ensureOrderBoardSlotsFilled(snap.deliveries, savedSeq, Math.random, this.day);
    this.deliveries = stocked.deliveries;
    this.nextOrderSequence = stocked.nextOrderSequence;
    this.dayDeliveriesCount = getDeliveredTodayCount({
      day: this.day,
      deliveries: this.deliveries,
      orderHistory: this.orderHistory,
    });
    this.syncDeliveryVisuals();
    syncTownVillagerOrders(this.world.townResidents, this.deliveries);
    this.syncActiveParcelVisual();
    this.syncOrderBoardVisual();
    this.syncPackingCrateVisual(false);
    this.updateAtmosphere(0.016);
    this.captureDayStartSnapshot();

    if (options?.enterGame) {
      this.setMode('playing');
      this.audio.startAmbience();
      this.showToast(
        options.toast ??
          this.t(
            `Progresso da conta restaurado (Dia ${this.day})!`,
            `Account progress restored (Day ${this.day})!`
          )
      );
    } else {
      this.emitHud();
    }
  }

  public resumeGame() {
    if (this.mode === 'paused') {
      this.setMode('playing');
    }
  }

  public returnToTitle() {
    this.cancelWakeCutscene();
    this.resetTransientNarrativeCutscenes();
    this.resetRoadGiantEncounter(true);
    this.notifyProgressChanged(true);
    this.setMode('title');
  }

  public togglePause() {
    if (
      this.wakeCutscene.active ||
      this.blackCutscene.active ||
      this.amanitaStaging.active ||
      this.skyTitleState.movementLocked ||
      this.jumpscareTimer > 0 ||
      this.roadGiantState.phase === 'crush_cutscene'
    ) {
      return;
    }
    if (this.activeOverlay !== 'none') {
      this.closeOverlay();
      return;
    }
    if (this.mirrorFocusPhase !== 'idle') {
      this.closeMirrorInspect();
      return;
    }
    if (this.activeStation !== 'none') {
      this.closeStationModal();
      return;
    }
    if (this.mode === 'playing') {
      this.notifyProgressChanged(true);
      this.setMode('paused');
    } else if (this.mode === 'paused') {
      this.setMode('playing');
    }
  }

  public toggleHeadBob() {
    this.settings.headBobEnabled = !this.settings.headBobEnabled;
    this.emitHud();
  }

  public togglePs1Jitter() {
    this.settings.ps1JitterEnabled = !this.settings.ps1JitterEnabled;
    const v = this.settings.ps1JitterEnabled ? 1.0 : 0.0;
    this.ps1Uniforms.uPs1Jitter.value = v;
    this.viewmodel.uniforms.uPs1Jitter.value = v;
    this.emitHud(true);
  }

  public setGraphicsQuality(mode: GraphicsQualityMode) {
    if (!isValidGraphicsQuality(mode) || this.settings.graphicsQuality === mode) return;
    this.settings.graphicsQuality = mode;
    saveStoredGraphicsQuality(mode);
    this.ps1Uniforms.uMaxWorldLights.value = GRAPHICS_QUALITY_PRESETS[mode].maxWorldLights;
    this.handleResize();
    this.updateAtmosphere(0.016);
    this.syncPs1LightUniforms();
    if (this.mode !== 'title') {
      this.notifyProgressChanged(false);
    }
    this.emitHud(true);
  }

  public cycleGraphicsQuality() {
    this.setGraphicsQuality(cycleGraphicsQuality(this.settings.graphicsQuality ?? 'high'));
  }

  public setBottomHudHintsEnabled(enabled: boolean) {
    if (this.settings.bottomHudHintsEnabled === enabled) return;
    this.settings.bottomHudHintsEnabled = enabled;
    saveStoredBottomHudHints(enabled);
    if (this.mode !== 'title') {
      this.notifyProgressChanged(false);
    }
    this.emitHud();
  }

  public toggleBottomHudHints() {
    this.setBottomHudHintsEnabled(!this.settings.bottomHudHintsEnabled);
  }

  private persistAudioSettings() {
    try {
      localStorage.setItem(
        AUDIO_SETTINGS_KEY,
        JSON.stringify({
          muted: this.settings.muted,
          masterVolume: this.settings.masterVolume,
          sfxVolume: this.settings.sfxVolume,
          ambienceVolume: this.settings.ambienceVolume,
          voicesVolume: this.settings.voicesVolume,
        })
      );
    } catch {
      // ignore
    }
  }

  public toggleMute() {
    this.settings.muted = !this.settings.muted;
    this.audio.setMuted(this.settings.muted);
    this.persistAudioSettings();
    this.emitHud();
  }

  public setVolumeSettings(
    partial: Partial<AudioVolumeSettings>,
    previewCategory?: AudioCategory | 'master'
  ) {
    const clampVol = (val: unknown, fb: number) =>
      typeof val === 'number' && Number.isFinite(val)
        ? Math.max(0, Math.min(1, Math.round(val * 100) / 100))
        : fb;
    this.settings.masterVolume = clampVol(partial.masterVolume, this.settings.masterVolume);
    this.settings.sfxVolume = clampVol(partial.sfxVolume, this.settings.sfxVolume);
    this.settings.ambienceVolume = clampVol(partial.ambienceVolume, this.settings.ambienceVolume);
    this.settings.voicesVolume = clampVol(partial.voicesVolume, this.settings.voicesVolume);
    this.audio.setVolumeSettings({
      masterVolume: this.settings.masterVolume,
      sfxVolume: this.settings.sfxVolume,
      ambienceVolume: this.settings.ambienceVolume,
      voicesVolume: this.settings.voicesVolume,
    });
    if (previewCategory) {
      this.audio.playVolumePreview(previewCategory);
    }
    this.persistAudioSettings();
    this.emitHud();
  }

  public resetVolumeSettings() {
    this.settings.muted = false;
    this.audio.setMuted(false);
    this.setVolumeSettings({ ...DEFAULT_AUDIO_VOLUME_SETTINGS }, 'master');
  }

  private t(pt: string, en: string): string {
    return this.settings.language === 'en' ? en : pt;
  }

  private scheduleTimeout(fn: () => void, delayMs: number): number {
    const id = window.setTimeout(() => {
      this.pendingTimeoutIds.delete(id);
      if (!this.disposed) {
        fn();
      }
    }, delayMs);
    this.pendingTimeoutIds.add(id);
    return id;
  }

  private clearPendingTimeouts() {
    for (const id of this.pendingTimeoutIds) {
      window.clearTimeout(id);
    }
    this.pendingTimeoutIds.clear();
  }

  private getCachedCauldronEval(lang: GameLanguage): CauldronEvalResult {
    const key = this.cauldronIngredients.join('|');
    if (
      this.cauldronEvalCache &&
      this.cauldronEvalCache.key === key &&
      this.cauldronEvalCache.lang === lang
    ) {
      return this.cauldronEvalCache.result;
    }
    const result = evaluateCauldronMix(this.cauldronIngredients, lang);
    this.cauldronEvalCache = { key, lang, result };
    return result;
  }

  public setLanguage(lang: GameLanguage) {
    if (!isValidGameLanguage(lang) || this.settings.language === lang) return;
    this.settings.language = lang;
    saveStoredLanguage(lang);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang === 'en' ? 'en' : 'pt-BR';
    }
    this.viewmodel.setLanguage(lang);
    this.updateSkyTitleTexture();
    if (this.blackCutscene.active && this.blackCutscene.id) {
      const script = NARRATIVE_CUTSCENE_SCRIPTS[this.blackCutscene.id];
      const slide = script.slides[this.blackCutscene.slideIndex] ?? script.slides[0];
      const updatedText = lang === 'en' ? slide.en : slide.pt;
      this.blackCutscene = {
        ...this.blackCutscene,
        language: lang,
        fullText: updatedText,
      };
    }
    this.syncRecipePoster();
    this.syncPhotoGalleryBoard();
    if (this.leftHandItem === 'recipe_book') {
      this.refreshRecipeBookView();
    } else {
      this.refreshBestiaryView();
    }
    this.syncActiveParcelVisual();
    this.syncOrderBoardVisual();
    this.syncTownCrystalsVisual();
    this.syncBackpackContents();
    this.world.syncTownSignsLanguage(lang);
    this.world.signposts.forEach((sp) => {
      sp.refreshSign(sp.inFogZone, 0, sp.revealProgress, lang);
    });
    if (this.activeDialogue?.kind === 'recipient') {
      const dlgOrderId = this.activeDialogue.orderId;
      const order = this.deliveries.find((d) => d.id === dlgOrderId);
      if (order) {
        const lines = getRecipientDialogue(order, lang);
        this.activeDialogue = {
          ...this.activeDialogue,
          townName: getTownName(order.townId, lang, order.townName),
          recipientName: getRecipientName(order.recipient, lang),
          greeting: lines.greeting,
          deliveredLine: lines.deliveredLine,
        };
      }
    } else if (this.activeDialogue?.kind === 'shop') {
      const shop = SHOP_CATALOG[this.activeDialogue.shopId];
      if (shop) {
        const copy = getShopCopy(shop.id, lang, {
          shopName: shop.name,
          keeperName: shop.keeperName,
          greeting: shop.greeting,
        });
        this.activeDialogue = {
          ...this.activeDialogue,
          townName: getTownName(shop.townId, lang, shop.townName),
          shopName: copy.shopName,
          keeperName: copy.keeperName,
          greeting: copy.greeting,
        };
      }
    }
    if (this.recentBadgeUnlock) {
      const fallbackBadge = BADGE_BY_ID[this.recentBadgeUnlock.id] ?? {
        title: this.recentBadgeUnlock.title,
        description: '',
      };
      const badgeCopy = getBadgeCopy(this.recentBadgeUnlock.id, lang, fallbackBadge);
      this.recentBadgeUnlock = {
        ...this.recentBadgeUnlock,
        title: badgeCopy.title,
      };
    }
    if (this.mode !== 'title') {
      this.notifyProgressChanged(true);
    }
    this.emitHud();
  }

  public setDifficulty(difficulty: DifficultyId) {
    if (!isValidDifficultyId(difficulty) || this.settings.difficulty === difficulty) return;
    this.settings.difficulty = difficulty;
    try {
      localStorage.setItem(DIFFICULTY_KEY, difficulty);
    } catch {
      // ignore
    }
    this.emitHud();
  }

  public getActiveControlMode(): ActiveControlMode {
    return resolveActiveControlMode(this.settings.inputModePreference, this.detectedControlMode);
  }

  public setInputModePreference(preference: InputModePreference) {
    if (this.settings.inputModePreference === preference) return;
    this.settings.inputModePreference = preference;
    try {
      localStorage.setItem(INPUT_MODE_KEY, preference);
    } catch {
      // ignore
    }
    if (this.getActiveControlMode() === 'touch') {
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock?.();
      }
      this.isDraggingLook = false;
    } else {
      this.resetTouchInputs();
    }
    this.emitHud();
  }

  public cycleInputModePreference() {
    this.setInputModePreference(nextInputModePreference(this.settings.inputModePreference));
  }

  private notifyControlActivity(mode: ActiveControlMode) {
    if (this.detectedControlMode === mode) return;
    const prevResolved = this.getActiveControlMode();
    this.detectedControlMode = mode;
    const nextResolved = this.getActiveControlMode();
    if (prevResolved !== nextResolved) {
      if (nextResolved === 'touch') {
        if (document.pointerLockElement === this.renderer.domElement) {
          document.exitPointerLock?.();
        }
        this.isDraggingLook = false;
      } else {
        this.resetTouchInputs();
      }
      this.emitHud();
    }
  }

  private resetTouchInputs() {
    this.touchMoveForward = 0;
    this.touchMoveStrafe = 0;
    this.touchSprintActive = false;
    this.touchJumpHeld = false;
    this.touchDescendHeld = false;
    this.activeLookTouchId = null;
  }

  public setKeybinds(next: KeybindMap) {
    this.keybinds = { ...next };
    this.keysHeld.clear();
  }

  public toggleCameraPerspective() {
    if (!this.canToggleCameraPerspective()) return;
    this.cameraMode = toggleCameraPerspectiveMode(this.cameraMode);
    if (this.cameraMode === 'third_person') {
      this.thirdPersonCurrentDist = this.thirdPersonTargetDist;
      this.thirdPersonClippedDist = this.thirdPersonTargetDist;
    }
    this.audio.playInteract();
    this.emitHud();
  }

  public triggerMountDismount() {
    if (this.mode !== 'playing' || this.jumpscareTimer > 0 || this.studyPickupAnimTimer > 0) return;
    if (this.body.isMounted) {
      this.dismountDragonfly();
      this.emitHud();
      return;
    }
    if (
      this.activeInteractable?.kind === 'dragonfly' ||
      this.activeInteractable?.kind === 'giant_frog'
    ) {
      this.interactJustPressed = true;
    }
  }

  private isActionKeyHeld(action: KeybindAction): boolean {
    const code = this.keybinds[action];
    if (this.keysHeld.has(code)) return true;
    if (action === 'sprint' && code === 'ShiftLeft' && this.keysHeld.has('ShiftRight')) return true;
    if (action === 'moveForward' && code === DEFAULT_KEYBINDS.moveForward && this.keysHeld.has('ArrowUp')) return true;
    if (action === 'moveBackward' && code === DEFAULT_KEYBINDS.moveBackward && this.keysHeld.has('ArrowDown')) return true;
    if (action === 'moveLeft' && code === DEFAULT_KEYBINDS.moveLeft && this.keysHeld.has('ArrowLeft')) return true;
    if (action === 'moveRight' && code === DEFAULT_KEYBINDS.moveRight && this.keysHeld.has('ArrowRight')) return true;
    return false;
  }

  public triggerPrimaryAction() {
    if (this.mode !== 'playing' || this.jumpscareTimer > 0 || this.studyPickupAnimTimer > 0) return;
    if (this.wakeCutscene.active) {
      this.skipWakeCutscene();
      return;
    }
    if (this.isBeingDragged) {
      this.struggleJustPressed = true;
    } else {
      this.interactJustPressed = true;
    }
  }

  public triggerSecondaryEmptyAction() {
    if (this.mode !== 'playing' || this.wakeCutscene.active || this.studyPickupAnimTimer > 0) return;
    if (!this.body.isMounted && this.activeInteractable?.kind === 'dragonfly') {
      this.petDragonfly();
      return;
    }
    if (this.isHoldingPolaroidFilm() && !this.activeShelfTarget) {
      this.reloadPolaroidFilm();
      return;
    }
    if (!this.body.isMounted && this.activeInteractable?.kind === 'wood_shed') {
      const res = withdrawStickFromShed(this.cabinFireState, 1, this.settings.language);
      if (res.ok) {
        this.cabinFireState = res.nextState;
        this.world.syncWoodShed(this.cabinFireState.shedSticks);
        this.audio.playStickPickup();
        this.notifyProgressChanged(false);
      } else {
        this.audio.playHurt();
        this.showToast(res.message);
      }
      this.emitHud();
      return;
    }
    if (
      !this.body.isMounted &&
      this.activeInteractable?.kind === 'cauldron' &&
      this.cauldronIngredients.length > 0
    ) {
      this.emptyCauldron();
    } else if (
      !this.body.isMounted &&
      this.activeInteractable?.kind === 'packing_station' &&
      this.packingBenchPotions.length > 0
    ) {
      this.retrievePotionFromPackingCrate();
    }
  }

  public setTouchMovement(strafe: number, forward: number, sprintActive = false) {
    this.lastTouchEventTime = performance.now();
    this.notifyControlActivity('touch');
    this.audio.startAmbience();
    this.touchMoveStrafe = Math.max(-1, Math.min(1, strafe));
    this.touchMoveForward = Math.max(-1, Math.min(1, forward));
    this.touchSprintActive = Boolean(sprintActive);
  }

  public setTouchJumpHeld(held: boolean) {
    this.lastTouchEventTime = performance.now();
    this.notifyControlActivity('touch');
    this.audio.startAmbience();
    if (held && !this.touchJumpHeld) {
      this.jumpJustPressed = true;
      if (this.isBeingDragged) {
        this.struggleJustPressed = true;
      }
    }
    this.touchJumpHeld = held;
  }

  public setTouchDescendHeld(held: boolean) {
    this.lastTouchEventTime = performance.now();
    this.notifyControlActivity('touch');
    this.audio.startAmbience();
    this.touchDescendHeld = held;
  }

  public triggerTouchPrimaryAction() {
    this.lastTouchEventTime = performance.now();
    this.notifyControlActivity('touch');
    this.audio.startAmbience();
    this.triggerPrimaryAction();
  }

  public triggerTouchSecondaryAction() {
    this.lastTouchEventTime = performance.now();
    this.notifyControlActivity('touch');
    this.audio.startAmbience();
    this.triggerSecondaryEmptyAction();
  }

  public equipLeftHand(item: LeftHandItem) {
    if (this.studyPickupAnimTimer > 0) return;
    if (item === 'none') {
      if (this.blockIfCarryingWellBucket()) return;
      this.leftHandItem = 'none';
      this.equippedPotionId = null;
      this.equippedIngredientId = null;
      this.wateringAnimTimer = 0;
      this.emitHud();
      return;
    }
    if (item === 'potion' || item === 'ingredient') {
      this.toggleOverlay('backpack');
      return;
    }
    if (this.blockIfCarryingWellBucket()) return;
    if (item === 'empty_flask') {
      this.equipEmptyFlaskInHand();
      return;
    }
    if (item === 'watering_can') {
      if (!this.hasWateringCan) {
        this.audio.playHurt();
        this.showToast(
          this.t(
            'Pegue o Regador ao lado da porta da cabana.',
            'Pick up the Watering Can beside the cabin front door.'
          )
        );
        return;
      }
      if (this.leftHandItem === 'watering_can') {
        this.leftHandItem = 'none';
        this.wateringAnimTimer = 0;
        this.audio.playTone(280, 0.05, 'triangle', 0.04);
      } else {
        this.leftHandItem = 'watering_can';
        this.equippedPotionId = null;
        this.equippedIngredientId = null;
        this.wateringAnimTimer = 0;
        this.resetBestiaryBookState();
        this.resetRecipeBookState();
        this.audio.playTone(390, 0.07, 'triangle', 0.055);
      }
      this.emitHud();
      return;
    }
    if (item === 'bestiary') {
      this.toggleBestiaryInHand();
      return;
    }
    if (item === 'recipe_book') {
      this.toggleRecipeBookInHand();
      return;
    }
    if (item === 'polaroid_film') {
      this.equipPolaroidFilmInHand();
      return;
    }
    if (this.carriedParcels.length === 0) {
      this.showToast(
        this.t(
          'Nenhuma Caixa Embalada na bolsa. Embale na Mesa de Embalagem!',
          'No Packed Box in your bag. Seal one at the Packing Bench!'
        )
      );
      return;
    }
    if (this.leftHandItem === 'parcel_box') {
      if (this.carriedParcels.length > 1) {
        const swapped = swapCarriedParcelSlots(this.carriedParcels, this.settings.language);
        if (swapped.ok) {
          this.carriedParcels = swapped.parcels;
          this.syncActiveParcelVisual();
        }
      } else {
        this.leftHandItem = 'none';
      }
    } else {
      if (this.activeInteractable?.kind === 'delivery_box' && this.carriedParcels.length > 1) {
        const spotId = this.activeInteractable.id.replace(/^delivery-/, '');
        const rackParcels = this.getRackParcels();
        const matchingRack =
          rackParcels.find((p) => p.houseId === spotId) ??
          rackParcels.find((p) => p.townId === this.activeInteractable?.townId);
        if (matchingRack) {
          const swapped = swapCarriedParcelSlots(
            this.carriedParcels,
            this.settings.language,
            matchingRack.orderId
          );
          if (swapped.ok) this.carriedParcels = swapped.parcels;
        }
      }
      this.leftHandItem = 'parcel_box';
      this.equippedPotionId = null;
      this.equippedIngredientId = null;
      this.wateringAnimTimer = 0;
      this.resetBestiaryBookState();
      this.resetRecipeBookState();
      this.syncActiveParcelVisual();
    }
    this.audio.playTone(320, 0.06, 'triangle', 0.05);
    this.emitHud();
  }

  private resetBestiaryBookState() {
    this.bestiaryBookPhase = 'closed';
    this.bestiaryBookOpenProgress = 0;
    this.bestiaryPendingCloseUnequip = false;
    this.bestiaryFlipProgress = 0;
    this.bestiaryPageBounds = null;
  }

  private resetRecipeBookState() {
    this.recipeBookPhase = 'closed';
    this.recipeBookOpenProgress = 0;
    this.recipeBookPendingCloseUnequip = false;
    this.recipeBookFlipProgress = 0;
    this.recipeBookPageBounds = null;
  }

  private areBestiaryBoundsEqual(
    a: BestiarySpreadScreenBounds | null,
    b: BestiarySpreadScreenBounds | null
  ): boolean {
    if (a === b) return true;
    if (!a || !b) return false;
    return (
      a.left.leftPct === b.left.leftPct &&
      a.left.topPct === b.left.topPct &&
      a.left.widthPct === b.left.widthPct &&
      a.left.heightPct === b.left.heightPct &&
      a.right.leftPct === b.right.leftPct &&
      a.right.topPct === b.right.topPct &&
      a.right.widthPct === b.right.widthPct &&
      a.right.heightPct === b.right.heightPct
    );
  }

  private syncBookPageBounds(emitIfChanged = true) {
    const baseAllowed =
      this.mode === 'playing' &&
      !this.wakeCutscene.active &&
      this.backpackPhase === 'closed' &&
      !this.polaroidViewfinderActive;

    const canShowBestiary =
      baseAllowed && this.leftHandItem === 'bestiary' && this.bestiaryBookPhase === 'open';
    const nextBestiaryBounds = canShowBestiary
      ? this.viewmodel.getBestiaryOpenPageBounds()
      : null;

    const canShowRecipeBook =
      baseAllowed && this.leftHandItem === 'recipe_book' && this.recipeBookPhase === 'open';
    const nextRecipeBounds = canShowRecipeBook
      ? this.viewmodel.getBestiaryOpenPageBounds()
      : null;

    let changed = false;
    if (!this.areBestiaryBoundsEqual(this.bestiaryPageBounds, nextBestiaryBounds)) {
      this.bestiaryPageBounds = nextBestiaryBounds;
      changed = true;
    }
    if (!this.areBestiaryBoundsEqual(this.recipeBookPageBounds, nextRecipeBounds)) {
      this.recipeBookPageBounds = nextRecipeBounds;
      changed = true;
    }
    if (changed && emitIfChanged) {
      this.emitHud();
    }
  }

  private hydrateBestiaryPhotoImages() {
    for (const id of Object.keys(this.bestiaryPhotos) as BestiaryEntryId[]) {
      const dataUrl = this.bestiaryPhotos[id];
      if (!dataUrl || this.bestiaryPhotoImages[id]) continue;
      const img = new Image();
      img.onload = () => {
        this.bestiaryPhotoImages[id] = img;
        this.refreshBestiaryView();
        this.syncPhotoGalleryBoard();
      };
      img.src = dataUrl;
    }
    for (const id of this.bestiaryDiscoveredIds) {
      if (this.bestiaryPhotoImages[id] || this.bestiaryPhotos[id]) continue;
      const entry = BESTIARY_ENTRY_BY_ID[id];
      if (!entry) continue;
      const fallbackUrl = buildFallbackBestiaryPortraitDataUrl(entry);
      if (!fallbackUrl) continue;
      const img = new Image();
      img.onload = () => {
        if (!this.bestiaryPhotoImages[id]) {
          this.bestiaryPhotoImages[id] = img;
          this.refreshBestiaryView();
          this.syncPhotoGalleryBoard();
        }
      };
      img.src = fallbackUrl;
    }
    for (const scenic of this.scenicPolaroidPhotos) {
      if (scenic.image || !scenic.dataUrl) continue;
      const img = new Image();
      img.onload = () => {
        scenic.image = img;
        this.syncPhotoGalleryBoard();
      };
      img.src = scenic.dataUrl;
    }
  }

  private prewarmBookCaches() {
    void ensureBestiaryPixelFontLoaded();
    for (const id of this.bestiaryDiscoveredIds) {
      if (!this.bestiaryPhotos[id] && !this.bestiaryFallbackPhotoUrls[id]) {
        const entry = BESTIARY_ENTRY_BY_ID[id];
        if (entry) {
          const fallbackUrl = buildFallbackBestiaryPortraitDataUrl(entry);
          if (fallbackUrl) {
            this.bestiaryFallbackPhotoUrls[id] = fallbackUrl;
          }
        }
      }
    }
    this.hydrateBestiaryPhotoImages();
    this.viewmodel.preloadBookAssets({
      activeBook: this.leftHandItem === 'recipe_book' ? 'recipe_book' : 'bestiary',
      bestiarySpread: this.bestiaryLastSpread,
      bestiaryDiscoveredIds: this.bestiaryDiscoveredIds,
      bestiaryPhotoImages: this.bestiaryPhotoImages,
      recipeSpread: this.recipeBookLastSpread,
      discoveredIngredients: this.discoveredIngredients,
      discoveredRecipes: this.discoveredRecipes,
      lang: this.settings.language,
    });
  }

  private refreshBestiaryView() {
    if (this.leftHandItem === 'recipe_book') return;
    this.viewmodel.refreshBestiarySpread(
      this.bestiaryLastSpread,
      this.bestiaryDiscoveredIds,
      this.bestiaryPhotoImages,
      this.settings.language
    );
  }

  private refreshRecipeBookView() {
    if (this.leftHandItem === 'bestiary') return;
    this.viewmodel.refreshRecipeBookSpread(
      this.recipeBookLastSpread,
      this.discoveredIngredients,
      this.discoveredRecipes,
      this.settings.language
    );
  }

  private syncPhotoGalleryBoard() {
    this.pendingGalleryPinSync = false;
    this.world.syncPhotoGalleryBoard(
      this.bestiaryDiscoveredIds,
      this.bestiaryPhotoImages,
      this.scenicPolaroidPhotos,
      this.settings.language,
      this.polaroidMemos
    );
  }

  private resolveGalleryPinIdAtWorldPoint(worldPoint: THREE.Vector3): string | null {
    const pt = this.world.getPhotoGalleryCanvasPointFromWorld(worldPoint);
    if (!pt) return null;
    const pins = buildPhotoGalleryPinEntries(
      this.bestiaryDiscoveredIds,
      this.bestiaryPhotoImages,
      this.scenicPolaroidPhotos,
      this.settings.language,
      this.polaroidMemos
    );
    const hitIdx = findPhotoGalleryPinIndexAtPoint(pt.x, pt.y, pins.length);
    return hitIdx !== null ? pins[hitIdx]?.id ?? null : null;
  }

  private buildHudPhotoGalleryItems(): PolaroidGalleryItem[] {
    const lang = this.settings.language;
    const pins = buildPhotoGalleryPinEntries(
      this.bestiaryDiscoveredIds,
      this.bestiaryPhotoImages,
      this.scenicPolaroidPhotos,
      lang,
      this.polaroidMemos
    );
    const fallbackClockStamp = formatDefaultPolaroidDateStamp(
      this.day,
      formatClock(this.hourFloat),
      lang
    );
    return pins.map((pin) => {
      let dataUrl: string | null = null;
      let categoryLabel = this.t('Paisagem', 'Scenic');
      let defaultDateStamp = fallbackClockStamp;
      if (pin.kind === 'bestiary' && pin.entry) {
        const rawCat =
          BESTIARY_CATEGORIES.find((c) => c.id === pin.entry!.category) ?? BESTIARY_CATEGORIES[0];
        categoryLabel = getBestiaryCategoryCopy(pin.entry.category, lang, rawCat).shortTitle;
        dataUrl = this.bestiaryPhotos[pin.entry.id] ?? null;
        if (!dataUrl) {
          let cached = this.bestiaryFallbackPhotoUrls[pin.entry.id];
          if (!cached) {
            cached = buildFallbackBestiaryPortraitDataUrl(pin.entry);
            if (cached) {
              this.bestiaryFallbackPhotoUrls[pin.entry.id] = cached;
            }
          }
          dataUrl = cached || null;
        }
      } else {
        const scenic = this.scenicPolaroidPhotos.find((s) => s.id === pin.id);
        dataUrl = scenic?.dataUrl ?? null;
        if (scenic) {
          defaultDateStamp = formatDefaultPolaroidDateStamp(scenic.day, scenic.clockText, lang);
        }
      }
      return {
        id: pin.id,
        kind: pin.kind,
        categoryLabel,
        badge: pin.badge,
        accentHex: pin.accentHex,
        pinColorHex: pin.pinColorHex,
        defaultCaption: pin.defaultCaption,
        customMemo: pin.customMemo,
        caption: pin.caption,
        dateStamp: pin.dateStamp,
        defaultDateStamp,
        dataUrl,
      };
    });
  }

  private inspectPhotoGalleryBoard(targetPinId?: string | null) {
    if (
      this.mode !== 'playing' ||
      this.wakeCutscene.active ||
      this.activeStation !== 'none' ||
      this.activeDialogue !== null
    ) {
      return;
    }
    if (this.backpackPhase !== 'closed') {
      this.snapCloseBackpack3D();
    }
    if (this.polaroidViewfinderActive) {
      this.closePolaroidViewfinder(true);
    }
    const items = this.buildHudPhotoGalleryItems();
    const chosenId =
      targetPinId && items.some((it) => it.id === targetPinId)
        ? targetPinId
        : items[0]?.id ?? null;

    this.activeGalleryPinId = chosenId;
    this.activeOverlay = 'gallery';
    this.keysHeld.clear();
    this.isDraggingLook = false;
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
    this.audio.playTone(460, 0.05, 'triangle', 0.045);
    this.emitHud();
  }

  public selectPhotoGalleryItem(id: string | null) {
    this.activeGalleryPinId = id;
    this.emitHud();
  }

  public updatePolaroidMemo(id: string, memo: string, dateStamp: string) {
    if (!id) return;
    const cleanMemo = sanitizePolaroidMemoText(memo);
    const cleanDate = sanitizePolaroidDateStampText(dateStamp);
    const nextMemos = { ...this.polaroidMemos };
    if (!cleanMemo && !cleanDate) {
      delete nextMemos[id];
    } else {
      nextMemos[id] = { memo: cleanMemo, dateStamp: cleanDate };
    }
    this.polaroidMemos = sanitizePolaroidMemosMap(nextMemos);
    savePolaroidMemosCache(this.polaroidMemos);

    let scenicChanged = false;
    this.scenicPolaroidPhotos = this.scenicPolaroidPhotos.map((s) => {
      if (s.id !== id) return s;
      scenicChanged = true;
      return {
        ...s,
        customMemo: cleanMemo || undefined,
        dateStamp: cleanDate || s.dateStamp,
      };
    });
    if (scenicChanged) {
      saveScenicPolaroidsCache(this.scenicPolaroidPhotos);
    }

    this.activeGalleryPinId = id;
    this.syncPhotoGalleryBoard();
    this.audio.playInteract();
    this.notifyProgressChanged(false);
    this.emitHud();
  }

  public resetPolaroidMemo(id: string) {
    if (!id) return;
    const scenic = this.scenicPolaroidPhotos.find((s) => s.id === id);
    const defaultDate = scenic
      ? formatDefaultPolaroidDateStamp(scenic.day, scenic.clockText, this.settings.language)
      : '';
    this.updatePolaroidMemo(id, '', defaultDate);
  }

  public equipBestiaryInHand() {
    if (this.blockIfCarryingWellBucket()) return;
    if (!this.hasBestiaryKit) {
      this.audio.playHurt();
      this.showToast(
        this.t(
          'Colete o Bestiário na escrivaninha da cabana.',
          'Pick up the Bestiary on the cabin study desk.'
        )
      );
      return;
    }
    if (this.polaroidViewfinderActive) {
      this.closePolaroidViewfinder(false);
    }
    this.resetRecipeBookState();
    this.leftHandItem = 'bestiary';
    this.equippedPotionId = null;
    this.equippedIngredientId = null;
    this.wateringAnimTimer = 0;
    this.bestiaryBookPhase = 'closed';
    this.bestiaryBookOpenProgress = 0;
    this.bestiaryPendingCloseUnequip = false;
    this.bestiaryFlipProgress = 0;
    this.refreshBestiaryView();
    this.activeOverlay = 'none';
    this.keysHeld.clear();
    this.audio.playTone(360, 0.06, 'triangle', 0.05);
    this.emitHud();
  }

  public toggleBestiaryInHand() {
    if (
      this.mode !== 'playing' ||
      this.wakeCutscene.active ||
      this.studyPickupAnimTimer > 0 ||
      this.mirrorFocusPhase !== 'idle'
    )
      return;
    if (!this.hasBestiaryKit) {
      this.audio.playHurt();
      this.showToast(
        this.t(
          'Colete o Bestiário na escrivaninha da cabana.',
          'Pick up the Bestiary on the cabin study desk.'
        )
      );
      return;
    }
    const action = resolveTwoStepBookToggle(
      this.leftHandItem === 'bestiary',
      this.bestiaryBookPhase
    );
    if (action === 'equip') {
      this.equipBestiaryInHand();
      return;
    }
    if (action === 'close_to_hand') {
      this.closeBestiaryBook(false);
      return;
    }
    this.openBestiaryBook();
  }

  public openBestiaryBook() {
    if (!this.hasBestiaryKit || this.leftHandItem !== 'bestiary') return;
    if (this.bestiaryBookPhase === 'open' || this.bestiaryBookPhase === 'opening') return;
    if (this.polaroidViewfinderActive) {
      this.closePolaroidViewfinder(false);
    }
    this.bestiaryPendingCloseUnequip = false;
    this.bestiaryBookPhase = 'open';
    this.bestiaryBookOpenProgress = 1;
    this.refreshBestiaryView();
    this.viewmodel.snapOpenBookPose('bestiary');
    this.syncBookPageBounds(false);
    if (!isBestiaryPixelFontReady()) {
      void ensureBestiaryPixelFontLoaded().then(() => {
        if (!this.disposed) {
          this.refreshBestiaryView();
        }
      });
    }
    this.isDraggingLook = false;
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
    this.audio.playBestiaryBookToggle(true);
    this.emitHud(true);
  }

  public closeBestiaryBook(unequipAfterClose = false) {
    if (this.leftHandItem !== 'bestiary') return;
    if (this.bestiaryBookPhase === 'closed') {
      if (unequipAfterClose) {
        this.leftHandItem = 'none';
        this.emitHud();
      }
      return;
    }
    this.bestiaryPendingCloseUnequip = unequipAfterClose;
    this.bestiaryPageBounds = null;
    if (this.bestiaryBookPhase !== 'closing') {
      this.bestiaryBookPhase = 'closing';
      this.audio.playBestiaryBookToggle(false);
      this.emitHud();
    }
  }

  public stepBestiaryPage(delta: 1 | -1) {
    if (this.leftHandItem !== 'bestiary' || this.bestiaryBookPhase !== 'open') return;
    const next = clampBestiarySpread(this.bestiaryLastSpread + delta);
    if (next === this.bestiaryLastSpread) {
      if (delta < 0 && this.bestiaryLastSpread === 0) {
        this.closeBestiaryBook(false);
      }
      return;
    }
    this.bestiaryLastSpread = next;
    this.bestiaryFlipDirection = delta;
    this.bestiaryFlipProgress = 0.01;
    this.refreshBestiaryView();
    this.audio.playBestiaryPageFlip();
    this.notifyProgressChanged(false);
    this.emitHud();
  }

  public jumpBestiaryToSpread(spread: number) {
    if (this.leftHandItem !== 'bestiary' || this.bestiaryBookPhase !== 'open') return;
    const target = clampBestiarySpread(spread);
    if (target === this.bestiaryLastSpread) return;
    this.bestiaryFlipDirection = target > this.bestiaryLastSpread ? 1 : -1;
    this.bestiaryLastSpread = target;
    this.bestiaryFlipProgress = 0.01;
    this.refreshBestiaryView();
    this.audio.playBestiaryPageFlip();
    this.notifyProgressChanged(false);
    this.emitHud();
  }

  public equipRecipeBookInHand() {
    if (this.blockIfCarryingWellBucket()) return;
    if (!this.hasRecipeBook) {
      this.audio.playHurt();
      this.showToast(
        this.t(
          'Colete o Livro de Receitas na escrivaninha da cabana.',
          'Pick up the Recipe Book on the cabin study desk.'
        )
      );
      return;
    }
    if (this.polaroidViewfinderActive) {
      this.closePolaroidViewfinder(false);
    }
    this.resetBestiaryBookState();
    this.leftHandItem = 'recipe_book';
    this.equippedPotionId = null;
    this.equippedIngredientId = null;
    this.wateringAnimTimer = 0;
    this.recipeBookPhase = 'closed';
    this.recipeBookOpenProgress = 0;
    this.recipeBookPendingCloseUnequip = false;
    this.recipeBookFlipProgress = 0;
    this.refreshRecipeBookView();
    this.activeOverlay = 'none';
    this.keysHeld.clear();
    this.audio.playTone(360, 0.06, 'triangle', 0.05);
    this.emitHud();
  }

  public toggleRecipeBookInHand() {
    if (
      this.mode !== 'playing' ||
      this.wakeCutscene.active ||
      this.studyPickupAnimTimer > 0 ||
      this.mirrorFocusPhase !== 'idle'
    )
      return;
    if (!this.hasRecipeBook) {
      this.audio.playHurt();
      this.showToast(
        this.t(
          'Colete o Livro de Receitas na escrivaninha da cabana.',
          'Pick up the Recipe Book on the cabin study desk.'
        )
      );
      return;
    }
    const action = resolveTwoStepBookToggle(
      this.leftHandItem === 'recipe_book',
      this.recipeBookPhase
    );
    if (action === 'equip') {
      this.equipRecipeBookInHand();
      return;
    }
    if (action === 'close_to_hand') {
      this.closeRecipeBook(false);
      return;
    }
    this.openRecipeBook();
  }

  public openRecipeBook() {
    if (!this.hasRecipeBook || this.leftHandItem !== 'recipe_book') return;
    if (this.recipeBookPhase === 'open' || this.recipeBookPhase === 'opening') return;
    if (this.polaroidViewfinderActive) {
      this.closePolaroidViewfinder(false);
    }
    this.recipeBookPendingCloseUnequip = false;
    this.recipeBookPhase = 'open';
    this.recipeBookOpenProgress = 1;
    this.refreshRecipeBookView();
    this.viewmodel.snapOpenBookPose('recipe_book');
    this.syncBookPageBounds(false);
    if (!isBestiaryPixelFontReady()) {
      void ensureBestiaryPixelFontLoaded().then(() => {
        if (!this.disposed) {
          this.refreshRecipeBookView();
        }
      });
    }
    this.isDraggingLook = false;
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
    this.audio.playBestiaryBookToggle(true);
    this.emitHud(true);
  }

  public closeRecipeBook(unequipAfterClose = false) {
    if (this.leftHandItem !== 'recipe_book') return;
    if (this.recipeBookPhase === 'closed') {
      if (unequipAfterClose) {
        this.leftHandItem = 'none';
        this.emitHud();
      }
      return;
    }
    this.recipeBookPendingCloseUnequip = unequipAfterClose;
    this.recipeBookPageBounds = null;
    if (this.recipeBookPhase !== 'closing') {
      this.recipeBookPhase = 'closing';
      this.audio.playBestiaryBookToggle(false);
      this.emitHud();
    }
  }

  public stepRecipeBookPage(delta: 1 | -1) {
    if (this.leftHandItem !== 'recipe_book' || this.recipeBookPhase !== 'open') return;
    const next = clampRecipeBookSpread(this.recipeBookLastSpread + delta);
    if (next === this.recipeBookLastSpread) {
      if (delta < 0 && this.recipeBookLastSpread === 0) {
        this.closeRecipeBook(false);
      }
      return;
    }
    this.recipeBookLastSpread = next;
    this.recipeBookFlipDirection = delta;
    this.recipeBookFlipProgress = 0.01;
    this.refreshRecipeBookView();
    this.audio.playBestiaryPageFlip();
    this.emitHud();
  }

  public jumpRecipeBookToSpread(spread: number) {
    if (this.leftHandItem !== 'recipe_book' || this.recipeBookPhase !== 'open') return;
    const target = clampRecipeBookSpread(spread);
    if (target === this.recipeBookLastSpread) return;
    this.recipeBookFlipDirection = target > this.recipeBookLastSpread ? 1 : -1;
    this.recipeBookLastSpread = target;
    this.recipeBookFlipProgress = 0.01;
    this.refreshRecipeBookView();
    this.audio.playBestiaryPageFlip();
    this.emitHud();
  }

  public handlePolaroidKeyX() {
    if (
      this.mode !== 'playing' ||
      this.wakeCutscene.active ||
      this.studyPickupAnimTimer > 0 ||
      this.jumpscareTimer > 0 ||
      this.activeStation !== 'none' ||
      this.activeDialogue !== null ||
      this.activeOverlay !== 'none' ||
      this.backpackPhase !== 'closed'
    ) {
      return;
    }
    const action = resolvePolaroidKeyXAction({
      holdingPolaroidFilm: this.isHoldingPolaroidFilm(),
      hasPolaroidCamera: this.hasPolaroidCamera,
      filmRemaining: this.polaroidFilmRemaining,
      cartridges: this.consumables.polaroidFilmCartridges,
      maxFilmCapacity: POLAROID_FILM_CAPACITY,
    });
    if (action === 'toggle_viewfinder') {
      this.togglePolaroidViewfinder();
      return;
    }
    this.reloadPolaroidFilm();
  }

  public togglePolaroidViewfinder() {
    if (
      this.mode !== 'playing' ||
      this.wakeCutscene.active ||
      this.studyPickupAnimTimer > 0 ||
      this.jumpscareTimer > 0 ||
      this.activeStation !== 'none' ||
      this.activeDialogue !== null ||
      this.activeOverlay !== 'none' ||
      this.backpackPhase !== 'closed' ||
      this.mirrorFocusPhase !== 'idle'
    ) {
      return;
    }
    if (this.isHoldingPolaroidFilm()) {
      this.reloadPolaroidFilm();
      return;
    }
    if (!this.hasPolaroidCamera) {
      this.audio.playHurt();
      this.showToast(
        this.t(
          'Colete a Câmera Polaroid na escrivaninha da cabana.',
          'Pick up the Polaroid Camera on the cabin study desk.'
        )
      );
      return;
    }
    if (this.polaroidDevelopTimer > 0.25) {
      this.audio.playHurt();
      this.showToast(
        this.t(
          'Aguarde a foto terminar de revelar na câmera!',
          'Wait for the photo to finish developing!'
        )
      );
      return;
    }
    if (this.polaroidEquipPhase === 'ready' || this.polaroidEquipPhase === 'raising') {
      this.closePolaroidViewfinder(true);
      return;
    }
    if (this.leftHandItem === 'bestiary' && this.bestiaryBookPhase !== 'closed') {
      this.resetBestiaryBookState();
    }
    if (this.leftHandItem === 'recipe_book' && this.recipeBookPhase !== 'closed') {
      this.resetRecipeBookState();
    }
    this.polaroidZoom = clampCameraZoom(
      this.polaroidZoom,
      this.upgrades.cameraLensLevel,
      this.upgrades.cameraWideAngleLevel
    );
    // Inicia ou retoma a subida suave da câmera do peito/pescoço até a altura dos olhos
    this.polaroidViewfinderActive = false;
    this.polaroidEquipPhase = 'raising';
    this.audio.playPolaroidEquip(true);
    this.emitHud();
  }

  public closePolaroidViewfinder(playSound = false, immediate = false) {
    if (
      !this.polaroidViewfinderActive &&
      this.polaroidEquipPhase === 'stored' &&
      this.polaroidRaiseProgress <= 0 &&
      this.camera.fov === 70
    ) {
      return;
    }
    this.polaroidViewfinderActive = false;
    if (immediate || this.polaroidRaiseProgress <= 0.01) {
      this.polaroidEquipPhase = 'stored';
      this.polaroidRaiseProgress = 0;
      this.camera.fov = 70;
      this.camera.updateProjectionMatrix();
    } else {
      // Desce a câmera suavemente dos olhos de volta para a alça no pescoço
      this.polaroidEquipPhase = 'lowering';
    }
    if (playSound) {
      this.audio.playPolaroidEquip(false);
    }
    this.emitHud();
  }

  public adjustPolaroidZoom(deltaSteps: number) {
    if (!this.polaroidViewfinderActive) return;
    const nextZoom = stepCameraZoom(
      this.polaroidZoom,
      deltaSteps,
      this.upgrades.cameraLensLevel,
      this.upgrades.cameraWideAngleLevel
    );
    if (nextZoom === this.polaroidZoom) return;
    this.polaroidZoom = nextZoom;
    this.camera.fov = getCameraFovForZoom(this.polaroidZoom);
    this.camera.updateProjectionMatrix();
    this.audio.playTone(nextZoom > 1 ? 660 : nextZoom < 1 ? 440 : 520, 0.025, 'sine', 0.03);
    this.emitHud();
  }

  public capturePolaroidPhoto() {
    if (
      this.mode !== 'playing' ||
      !this.hasPolaroidCamera ||
      !this.polaroidViewfinderActive ||
      this.polaroidDevelopTimer > 0.25 ||
      this.polaroidReloadTimer > 0
    ) {
      return;
    }

    const shotConsume = consumePolaroidShot(this.polaroidFilmRemaining);
    if (!shotConsume.ok) {
      this.audio.playPolaroidEmptyClick();
      this.showToast(
        this.consumables.polaroidFilmCartridges > 0
          ? this.t(
              'Sem filme na câmera (0/10)! Aperte [R] para recarregar.',
              'Out of film (0/10)! Press [R] to reload.'
            )
          : this.t(
              'Sem filme na câmera (0/10)! Compre Filmes Polaroid na Banca de Mapas & Lentes.',
              'Out of film (0/10)! Buy Polaroid Film at the Maps & Lenses Stall.'
            )
      );
      this.emitHud();
      return;
    }
    this.polaroidFilmRemaining = shotConsume.nextRemaining;
    this.tutorialProgress.flags.usedPolaroidCamera = true;
    this.viewmodel.setPolaroidFilmStatus(this.polaroidFilmRemaining, POLAROID_FILM_CAPACITY);

    // Gather visible creatures (monsters + wildlife critters) framed by camera
    this.camera.updateMatrixWorld(true);
    this.camera.getWorldDirection(this._forward);
    const candidates: CameraSubjectCandidate[] = [];

    for (const m of this.world.monsters) {
      if (!m.group.visible) continue;
      candidates.push({
        id: m.sim.archetype,
        x: m.group.position.x,
        y: m.group.position.y + (m.sim.archetype === 'vine_hanged' ? 1.15 : 1.1),
        z: m.group.position.z,
        radius: 1.2,
        priorityWeight: 1.45,
      });
    }

    for (const c of this.world.critters) {
      if (!c.group.visible || c.captured) continue;
      c.group.getWorldPosition(this._v1);
      candidates.push({
        id: c.kind,
        x: this._v1.x,
        y: this._v1.y + 0.42,
        z: this._v1.z,
        radius: 0.72,
        priorityWeight: 1.05,
      });
    }

    for (const res of this.world.townResidents) {
      if (!res.group.visible || !isValidBestiaryEntryId(res.id)) continue;
      res.group.getWorldPosition(this._v1);
      candidates.push({
        id: res.id,
        x: this._v1.x,
        y: this._v1.y + 1.05,
        z: this._v1.z,
        radius: 0.9,
        priorityWeight: 1.3,
        maxDistanceOverride: 20,
      });
    }

    for (const landmark of this.world.townPhotoLandmarks) {
      candidates.push({
        id: landmark.id,
        x: landmark.x,
        y: landmark.y,
        z: landmark.z,
        radius: landmark.radius,
        priorityWeight: 1.05,
        maxDistanceOverride: 58,
      });
    }

    const shotEval = evaluateCameraShotTargets(
      this.camera.position,
      this._forward,
      70,
      this.polaroidZoom,
      candidates
    );

    // Offscreen 112x96 snapshot with subtle flash lift so night silhouettes stay legible
    const prevAspect = this.camera.aspect;
    const prevFov = this.camera.fov;
    const prevTarget = this.renderer.getRenderTarget();
    const prevLanternIntensity = this.playerLanternLight.intensity;
    const prevLanternDist = this.playerLanternLight.distance;

    this.playerLanternLight.intensity = Math.max(prevLanternIntensity, 4.2);
    this.playerLanternLight.distance = Math.max(
      prevLanternDist,
      28 * Math.max(1, this.polaroidZoom)
    );
    this.syncPs1LightUniforms();

    this.camera.aspect = 112 / 96;
    this.camera.fov = getCameraFovForZoom(this.polaroidZoom);
    this.camera.updateProjectionMatrix();

    this.renderer.setRenderTarget(this.photoCaptureRT);
    this.renderer.clear();
    this.renderer.render(this.scene, this.camera);
    this.renderer.readRenderTargetPixels(
      this.photoCaptureRT,
      0,
      0,
      112,
      96,
      this.photoCapturePixels
    );

    this.renderer.setRenderTarget(prevTarget);
    this.camera.aspect = prevAspect;
    this.camera.fov = prevFov;
    this.camera.updateProjectionMatrix();
    this.playerLanternLight.intensity = prevLanternIntensity;
    this.playerLanternLight.distance = prevLanternDist;
    this.syncPs1LightUniforms();

    const snapCanvas = document.createElement('canvas');
    snapCanvas.width = 112;
    snapCanvas.height = 96;
    const snapCtx = snapCanvas.getContext('2d');
    let dataUrl = '';
    if (snapCtx) {
      const imgData = snapCtx.createImageData(112, 96);
      const dst = imgData.data;
      const src = this.photoCapturePixels;
      for (let y = 0; y < 96; y++) {
        const srcRow = (95 - y) * 112 * 4;
        const dstRow = y * 112 * 4;
        for (let x = 0; x < 112; x++) {
          const si = srcRow + x * 4;
          const di = dstRow + x * 4;
          // Linear -> sRGB gamma + slight warm Polaroid exposure boost + 15-bit PS1 snap
          const r = Math.min(255, Math.round(Math.pow(src[si] / 255, 1 / 2.2) * 265) & 0xf8);
          const g = Math.min(255, Math.round(Math.pow(src[si + 1] / 255, 1 / 2.2) * 262) & 0xf8);
          const b = Math.min(255, Math.round(Math.pow(src[si + 2] / 255, 1 / 2.2) * 255) & 0xf8);
          dst[di] = r;
          dst[di + 1] = g;
          dst[di + 2] = b;
          dst[di + 3] = 255;
        }
      }
      snapCtx.putImageData(imgData, 0, 0);
      try {
        dataUrl = snapCanvas.toDataURL('image/png');
      } catch {
        dataUrl = '';
      }
    }

    this.viewmodel.setPolaroidCapturedImage(snapCanvas);

    const captureClockText = formatClock(this.hourFloat);
    const defaultDateStamp = formatDefaultPolaroidDateStamp(
      this.day,
      captureClockText,
      this.settings.language
    );

    const capturedIds = selectBestiaryCaptureTargets(shotEval);
    if (capturedIds.length > 0) {
      const reg = registerBestiaryPhotoSubjects(
        this.bestiaryDiscoveredIds,
        capturedIds,
        this.settings.language
      );
      this.bestiaryDiscoveredIds = reg.nextIds;
      const nextMemos = { ...this.polaroidMemos };
      for (const id of reg.updatedPhotoIds) {
        this.bestiaryPhotoImages[id] = snapCanvas;
        if (dataUrl) {
          this.bestiaryPhotos[id] = dataUrl;
        }
        const existingMemo = nextMemos[id];
        nextMemos[id] = {
          memo: existingMemo?.memo ?? '',
          dateStamp: existingMemo?.dateStamp || defaultDateStamp,
        };
      }
      this.polaroidMemos = sanitizePolaroidMemosMap(nextMemos);
      saveBestiaryPhotosCache(this.bestiaryPhotos);
      savePolaroidMemosCache(this.polaroidMemos);
      this.prewarmBookCaches();
      this.bestiaryAlertText =
        reg.alertMessage ?? this.t('Foto adicionada ao Bestiário', 'Photo added to Bestiary');
      this.bestiaryAlertTimer = 3.2;
      const monsterShotHits = capturedIds.filter(
        (id) => BESTIARY_ENTRY_BY_ID[id]?.kind === 'monster'
      ).length;
      if (monsterShotHits > 0) {
        this.monsterPhotosTaken += monsterShotHits;
      }
      const discoveredMonsterCount = this.bestiaryDiscoveredIds.filter(
        (id) => BESTIARY_ENTRY_BY_ID[id]?.kind === 'monster'
      ).length;
      if (
        monsterShotHits > 0 &&
        !this.hasSeenNarrative('bestiary_10_monsters') &&
        Math.max(this.monsterPhotosTaken, discoveredMonsterCount) >= 10
      ) {
        this.pendingBestiary10Cutscene = true;
        this.bestiary10DelayTimer = 0.85;
      }
      this.notifyProgressChanged(false);
    } else {
      const locLabel = this.isCameraInsideCabin()
        ? this.t(`Cabana · Dia ${this.day}`, `Cabin · Day ${this.day}`)
        : this.t(`Floresta · Dia ${this.day}`, `Forest · Day ${this.day}`);
      const scenicId = `scenic_${this.day}_${Date.now()}`;
      const nextScenic = [
        ...this.scenicPolaroidPhotos,
        {
          id: scenicId,
          label: locLabel,
          day: this.day,
          clockText: captureClockText,
          dateStamp: defaultDateStamp,
          dataUrl,
          image: snapCanvas,
        },
      ];
      const keptScenic = nextScenic.slice(-MAX_SCENIC_POLAROID_PHOTOS);
      const keptScenicIds = new Set(keptScenic.map((s) => s.id));
      const nextMemos = { ...this.polaroidMemos };
      for (const key of Object.keys(nextMemos)) {
        if (key.startsWith('scenic_') && !keptScenicIds.has(key)) {
          delete nextMemos[key];
        }
      }
      nextMemos[scenicId] = { memo: '', dateStamp: defaultDateStamp };
      this.scenicPolaroidPhotos = keptScenic;
      this.polaroidMemos = sanitizePolaroidMemosMap(nextMemos);
      saveScenicPolaroidsCache(this.scenicPolaroidPhotos);
      savePolaroidMemosCache(this.polaroidMemos);
      this.notifyProgressChanged(false);
    }

    this.polaroidViewfinderActive = false;
    this.polaroidEquipPhase = 'stored';
    this.polaroidRaiseProgress = 0;
    this.camera.fov = 70;
    this.camera.updateProjectionMatrix();
    this.polaroidFlashAlpha = 1.0;
    this.polaroidDevelopTimer = POLAROID_DEVELOP_ANIM_DURATION;
    this.pendingGalleryPinSync = true;
    this.audio.playPolaroidShutter();
    this.scheduleTimeout(() => {
      this.audio.playPolaroidDevelop();
    }, 150);
    this.emitHud();
  }

  private collectPolaroidCamera() {
    if (this.hasPolaroidCamera) return;
    this.hasPolaroidCamera = true;
    this.polaroidFilmRemaining = POLAROID_FILM_CAPACITY;
    this.viewmodel.setPolaroidFilmStatus(this.polaroidFilmRemaining, POLAROID_FILM_CAPACITY);
    this.world.syncPolaroidCameraDeskProp(false);
    this.viewmodel.setStudyPickupMode('camera_only');
    this.studyPickupAnimTimer = STUDY_PICKUP_ANIM_DURATION;
    this.syncBackpackContents();
    this.audio.playStudyPickupClothAndStrap();
    this.notifyProgressChanged(true);
    this.emitHud();
  }

  private collectBestiaryBook() {
    if (this.hasBestiaryKit) return;
    this.hasBestiaryKit = true;
    this.world.triggerDeskItemPickup('bestiary');
    this.world.syncStudyDeskKit(false);
    this.deskPickupCamTimer = DESK_PICKUP_ANIM_DURATION;
    this.syncBackpackContents();
    this.prewarmBookCaches();
    this.audio.playDeskBookPickup();
    this.notifyProgressChanged(true);
    this.emitHud();
  }

  private collectRecipeBook() {
    if (this.hasRecipeBook) return;
    this.hasRecipeBook = true;
    this.world.triggerDeskItemPickup('recipe_book');
    this.world.syncRecipeBookDeskProp(false);
    this.deskPickupCamTimer = DESK_PICKUP_ANIM_DURATION;
    this.prewarmBookCaches();
    this.audio.playDeskBookPickup();
    this.notifyProgressChanged(true);
    this.emitHud();
  }

  private handleBookClick(clientX: number, clientY: number): boolean {
    const isBestiary = this.leftHandItem === 'bestiary';
    const isRecipeBook = this.leftHandItem === 'recipe_book';
    if (!isBestiary && !isRecipeBook) return false;

    const bookKind: 'bestiary' | 'recipe_book' = isRecipeBook ? 'recipe_book' : 'bestiary';
    const phase = isRecipeBook ? this.recipeBookPhase : this.bestiaryBookPhase;
    const spread = isRecipeBook ? this.recipeBookLastSpread : this.bestiaryLastSpread;
    const flipProgress = isRecipeBook ? this.recipeBookFlipProgress : this.bestiaryFlipProgress;

    let ndcX = 0;
    let ndcY = 0;
    if (!this.isPointerLocked) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
        ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
      }
    }
    if (phase === 'closed') {
      if (!this.isPointerLocked) {
        const hitCover = this.viewmodel.raycastBestiaryClick(
          ndcX,
          ndcY,
          spread,
          this.bestiaryDiscoveredIds,
          false,
          bookKind
        );
        if (!hitCover) {
          return false;
        }
      }
      if (isRecipeBook) {
        this.openRecipeBook();
      } else {
        this.openBestiaryBook();
      }
      return true;
    }
    if (phase !== 'open' || flipProgress > 0) {
      return true;
    }
    const hit = this.viewmodel.raycastBestiaryClick(
      ndcX,
      ndcY,
      spread,
      this.bestiaryDiscoveredIds,
      true,
      bookKind
    );
    if (!hit) {
      // Fallback: left half navigates back, right half turns page forward
      const delta: 1 | -1 = ndcX < -0.05 ? -1 : 1;
      if (isRecipeBook) {
        this.stepRecipeBookPage(delta);
      } else {
        this.stepBestiaryPage(delta);
      }
      return true;
    }
    if (hit.kind === 'index_row' && hit.spread !== undefined) {
      if (isRecipeBook) {
        this.jumpRecipeBookToSpread(hit.spread);
      } else {
        this.jumpBestiaryToSpread(hit.spread);
      }
      return true;
    }
    if (hit.kind === 'left_page') {
      if (isRecipeBook) {
        this.stepRecipeBookPage(-1);
      } else {
        this.stepBestiaryPage(-1);
      }
      return true;
    }
    if (hit.kind === 'right_page') {
      if (isRecipeBook) {
        this.stepRecipeBookPage(1);
      } else {
        this.stepBestiaryPage(1);
      }
      return true;
    }
    if (isRecipeBook) {
      this.openRecipeBook();
    } else {
      this.openBestiaryBook();
    }
    return true;
  }

  public requestPointerLock() {
    if (
      this.mode !== 'playing' ||
      this.wakeCutscene.active ||
      this.activeStation !== 'none' ||
      this.activeDialogue !== null ||
      this.activeOverlay !== 'none' ||
      this.backpackPhase !== 'closed' ||
      (this.leftHandItem === 'bestiary' && this.bestiaryBookPhase === 'open') ||
      (this.leftHandItem === 'recipe_book' && this.recipeBookPhase === 'open')
    )
      return;
    const canvas = this.renderer.domElement;
    if (document.pointerLockElement !== canvas) {
      try {
        const res = canvas.requestPointerLock?.() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      } catch {
        // fallback drag look still works
      }
    }
  }

  private showToast(msg: string) {
    this.toastMessage = msg;
    this.toastTimer = 4.2;
    this.emitHud();
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
    window.addEventListener('pointerdown', this.handleGlobalPointerDown, { passive: true });
    document.addEventListener('visibilitychange', this.handleVisibility);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);

    const canvas = this.renderer.domElement;
    canvas.addEventListener('mousedown', this.handleMouseDown);
    canvas.addEventListener('wheel', this.handleWheel, { passive: false });
    canvas.addEventListener('contextmenu', this.handleContextMenu);
    canvas.addEventListener('touchstart', this.handleCanvasTouchStart, { passive: false });
    canvas.addEventListener('touchmove', this.handleCanvasTouchMove, { passive: false });
    canvas.addEventListener('touchend', this.handleCanvasTouchEnd, { passive: false });
    canvas.addEventListener('touchcancel', this.handleCanvasTouchEnd, { passive: false });
    window.addEventListener('mouseup', this.handleMouseUp);
    window.addEventListener('mousemove', this.handleMouseMove);
    canvas.addEventListener('webglcontextlost', this.handleContextLost);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored);
  }

  private handleResize = () => {
    const w = Math.max(320, this.container.clientWidth || window.innerWidth);
    const h = Math.max(200, this.container.clientHeight || window.innerHeight);
    const quality = this.settings.graphicsQuality ?? 'high';
    const ps1 = computePs1InternalSize(w, h, quality);
    const mirrorSize = computeMirrorRtSize(ps1.width, ps1.height, quality);
    this.renderer.setSize(ps1.width, ps1.height, false);
    this.ps1RenderTarget.setSize(ps1.width, ps1.height);
    this.mirrorRT.setSize(mirrorSize.width, mirrorSize.height);
    this.ps1Uniforms.uSnapResolution.value.set(ps1.width, ps1.height);
    this.viewmodel.uniforms.uSnapResolution.value.set(ps1.width, ps1.height);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.viewmodel.camera.aspect = w / h;
    this.viewmodel.camera.updateProjectionMatrix();
    this.syncSkyTitleScale();
    this.syncBookPageBounds(true);
  };

  private handleGlobalPointerDown = (e: PointerEvent) => {
    if (e.pointerType === 'touch') {
      this.lastTouchEventTime = performance.now();
      this.notifyControlActivity('touch');
    } else if (e.pointerType === 'mouse' && performance.now() - this.lastTouchEventTime > 700) {
      this.notifyControlActivity('pc');
    }
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    const target = e.target;
    if (
      this.uiModalBlocked ||
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      target instanceof HTMLSelectElement ||
      (target instanceof HTMLElement && target.isContentEditable)
    ) {
      return;
    }
    this.notifyControlActivity('pc');
    const code = e.code;
    if (
      matchesKeybind(code, this.keybinds, 'toggleCamera') &&
      (this.mode === 'playing' || this.mode === 'paused')
    ) {
      e.preventDefault();
    }
    if (this.mode === 'title') {
      if (code === 'Enter' || code === 'Space') {
        e.preventDefault();
        this.startNewGame();
      }
      return;
    }

    if (this.mode === 'playing' && this.blackCutscene.active) {
      return;
    }

    if (this.mode === 'playing' && this.wakeCutscene.active) {
      if (!e.repeat && (code === 'Space' || code === 'KeyE' || code === 'Enter' || code === 'Escape')) {
        e.preventDefault();
        this.skipWakeCutscene();
      }
      return;
    }

    if (
      this.mode === 'playing' &&
      (this.amanitaStaging.active ||
        this.roadGiantState.phase === 'pass_cutscene' ||
        this.roadGiantState.phase === 'crush_cutscene')
    ) {
      return;
    }

    if (this.mirrorFocusPhase !== 'idle') {
      if (!e.repeat && (code === 'Escape' || code === 'KeyE')) {
        e.preventDefault();
        this.closeMirrorInspect();
      } else if (!e.repeat && (code === 'ControlLeft' || code === 'ControlRight' || code === 'KeyC')) {
        e.preventDefault();
        this.toggleMirrorCrouchPreview();
      } else if (!e.repeat && code === 'Space') {
        e.preventDefault();
        this.triggerMirrorJumpPreview();
      } else if (!e.repeat && matchesKeybind(code, this.keybinds, 'removeCoat')) {
        e.preventDefault();
        this.unequipActiveCoat();
      } else if (
        code === 'KeyA' ||
        code === 'ArrowLeft' ||
        code === 'KeyD' ||
        code === 'ArrowRight' ||
        code === 'KeyW' ||
        code === 'ArrowUp' ||
        code === 'KeyS' ||
        code === 'ArrowDown'
      ) {
        e.preventDefault();
        this.keysHeld.add(code);
      }
      return;
    }

    if (this.crystalFocusPhase !== 'idle') {
      if (!e.repeat && (code === 'Escape' || code === 'KeyE' || code === 'Space')) {
        e.preventDefault();
        this.closeTownCrystalsInspect();
      }
      return;
    }

    if (this.activeDialogue !== null) {
      if (code === 'Escape' || code === 'KeyE') {
        e.preventDefault();
        this.closeDialogueModal();
      } else if ((code === 'Digit6' || code === 'Numpad6') && !e.repeat) {
        e.preventDefault();
        this.unequipHandItems();
      }
      return;
    }

    if (this.activeStation !== 'none') {
      if (code === 'Escape' || code === 'KeyE') {
        e.preventDefault();
        this.closeStationModal();
      } else if ((code === 'Digit6' || code === 'Numpad6') && !e.repeat) {
        e.preventDefault();
        this.unequipHandItems();
      }
      return;
    }

    if (this.backpackPhase === 'opening' || this.backpackPhase === 'open') {
      if (code === 'Escape' || matchesKeybind(code, this.keybinds, 'toggleBackpack')) {
        e.preventDefault();
        this.closeBackpack3D();
      } else if (code === 'Digit2') {
        e.preventDefault();
        this.snapCloseBackpack3D();
        this.toggleOverlay('list');
      } else if (code === 'Digit3') {
        e.preventDefault();
        this.snapCloseBackpack3D();
        this.toggleOverlay('map');
      } else if (code === 'Digit4' && !e.repeat) {
        e.preventDefault();
        this.snapCloseBackpack3D();
        this.equipLeftHand('parcel_box');
      } else if (code === 'Digit5' && !e.repeat) {
        e.preventDefault();
        this.snapCloseBackpack3D();
        this.equipLeftHand('watering_can');
      } else if ((code === 'Digit6' || code === 'Numpad6') && !e.repeat) {
        e.preventDefault();
        this.unequipHandItems();
      } else if (code === 'KeyQ' && !e.repeat) {
        e.preventDefault();
        this.snapCloseBackpack3D();
        this.toggleRecipeBookInHand();
      } else if (code === 'KeyZ' && !e.repeat) {
        e.preventDefault();
        this.snapCloseBackpack3D();
        this.toggleBestiaryInHand();
      } else if (this.backpackPhase === 'open') {
        if (code === 'ArrowLeft' || code === 'KeyA') {
          e.preventDefault();
          this.moveBackpackKeyboardSelection(-1, 0);
        } else if (code === 'ArrowRight' || code === 'KeyD') {
          e.preventDefault();
          this.moveBackpackKeyboardSelection(1, 0);
        } else if (code === 'ArrowUp' || code === 'KeyW') {
          e.preventDefault();
          this.moveBackpackKeyboardSelection(0, -1);
        } else if (code === 'ArrowDown' || code === 'KeyS') {
          e.preventDefault();
          this.moveBackpackKeyboardSelection(0, 1);
        } else if (code === 'Tab') {
          e.preventDefault();
          this.moveBackpackKeyboardSelection(0, 0, e.shiftKey ? -1 : 1);
        } else if ((code === 'Enter' || code === 'Space' || code === 'KeyE') && !e.repeat) {
          e.preventDefault();
          if (this.backpackHoveredEntry) {
            this.handleBackpackClickSelection();
          } else {
            this.moveBackpackKeyboardSelection(0, 0, 1);
          }
        }
      }
      return;
    }

    if (this.backpackPhase === 'closing') {
      if (matchesKeybind(code, this.keybinds, 'toggleBackpack')) {
        e.preventDefault();
        this.openBackpack3D();
      }
      return;
    }

    if (this.activeOverlay !== 'none') {
      if (code === 'Escape' || code === 'KeyE') {
        if (!e.repeat) {
          e.preventDefault();
          this.closeOverlay(true);
        }
      } else if (matchesKeybind(code, this.keybinds, 'toggleBackpack')) {
        if (!e.repeat) {
          e.preventDefault();
          this.closeOverlay(false);
          this.toggleBackpack3D();
        }
      } else if (code === 'Digit2') {
        if (!e.repeat) {
          e.preventDefault();
          this.toggleOverlay('list');
        }
      } else if (code === 'Digit3') {
        if (!e.repeat) {
          e.preventDefault();
          this.toggleOverlay('map');
        }
      } else if (code === 'Digit4') {
        if (!e.repeat) {
          e.preventDefault();
          this.closeOverlay(false);
          this.equipLeftHand('parcel_box');
        }
      } else if (code === 'Digit5') {
        if (!e.repeat) {
          e.preventDefault();
          this.closeOverlay(false);
          this.equipLeftHand('watering_can');
        }
      } else if (code === 'Digit6' || code === 'Numpad6') {
        if (!e.repeat) {
          e.preventDefault();
          this.unequipHandItems();
        }
      } else if (code === 'KeyQ') {
        if (!e.repeat) {
          e.preventDefault();
          this.closeOverlay(false);
          this.toggleRecipeBookInHand();
        }
      } else if (code === 'KeyZ') {
        if (!e.repeat) {
          e.preventDefault();
          this.closeOverlay(false);
          this.toggleBestiaryInHand();
        }
      }
      return;
    }

    if (code === 'Escape' && !this.isPointerLocked) {
      if (this.polaroidViewfinderActive) {
        e.preventDefault();
        this.closePolaroidViewfinder(true);
        return;
      }
      if (
        this.leftHandItem === 'bestiary' &&
        (this.bestiaryBookPhase === 'open' || this.bestiaryBookPhase === 'opening')
      ) {
        e.preventDefault();
        this.closeBestiaryBook(false);
        return;
      }
      if (
        this.leftHandItem === 'recipe_book' &&
        (this.recipeBookPhase === 'open' || this.recipeBookPhase === 'opening')
      ) {
        e.preventDefault();
        this.closeRecipeBook(false);
        return;
      }
    }

    if (this.coopChatOpen) {
      if (code === 'Escape') {
        e.preventDefault();
        this.setCoopChatOpen(false);
      }
      return;
    }

    if (code === 'KeyP' || (code === 'Escape' && !this.isPointerLocked)) {
      if (this.mode === 'playing' || this.mode === 'paused') {
        e.preventDefault();
        this.togglePause();
        return;
      }
    }

    if (code === 'KeyM') {
      this.toggleMute();
      return;
    }

    if (code === 'KeyB') {
      if (this.mode === 'playing' || this.mode === 'paused') {
        this.toggleHeadBob();
      }
      return;
    }

    if (this.mode !== 'playing') return;

    if (
      code === 'Enter' &&
      !e.repeat &&
      this.coopManager?.isConnected() &&
      this.activeOverlay === 'none' &&
      this.activeDialogue === null &&
      this.activeStation === 'none'
    ) {
      e.preventDefault();
      this.setCoopChatOpen(true);
      return;
    }
    if (code === 'KeyN' && !e.repeat && this.coopManager?.isConnected()) {
      this.triggerCoopPing();
      return;
    }
    if (code === 'KeyU' && !e.repeat && this.coopRadioOwned) {
      this.toggleCoopRadioMute();
      return;
    }

    if (code === 'ControlLeft' || code === 'ControlRight') {
      e.preventDefault();
    }

    if (!this.keysHeld.has(code)) {
      if (matchesKeybind(code, this.keybinds, 'jump')) this.jumpJustPressed = true;
      const isInteractKey = matchesKeybind(code, this.keybinds, 'interact');
      const isMountKey = matchesKeybind(code, this.keybinds, 'mountDismount');
      if (isInteractKey && isMountKey) {
        this.triggerPrimaryAction();
      } else {
        if (isInteractKey) this.triggerPrimaryAction();
        if (isMountKey) this.triggerMountDismount();
      }
      if (code === 'KeyF') this.triggerSecondaryEmptyAction();
      if (code === 'KeyR') {
        if (
          this.polaroidViewfinderActive ||
          this.polaroidEquipPhase === 'raising' ||
          this.isHoldingPolaroidFilm()
        ) {
          this.reloadPolaroidFilm();
        } else {
          this.useOilFlaskJustPressed = true;
        }
      }
      if (matchesKeybind(code, this.keybinds, 'toggleBackpack')) this.toggleBackpack3D();
      if (code === 'KeyG') this.useSoundFlaskJustPressed = true;
      if (code === 'KeyT') this.useSweetJustPressed = true;
      if (code === 'KeyK') this.useSprintTonicJustPressed = true;
      if (code === 'KeyZ') this.toggleBestiaryInHand();
      if (code === 'KeyX') this.handlePolaroidKeyX();
      if (code === 'Equal' || code === 'NumpadAdd') this.adjustPolaroidZoom(1);
      if (code === 'Minus' || code === 'NumpadSubtract') this.adjustPolaroidZoom(-1);
      if (code === 'KeyH') this.useHotTeaJustPressed = true;
      if (code === 'KeyJ') this.useWarmElixirJustPressed = true;
      if (matchesKeybind(code, this.keybinds, 'removeCoat')) {
        this.unequipActiveCoat();
      }
      if (code === 'Digit2') this.toggleOverlay('list');
      if (code === 'Digit3') this.toggleOverlay('map');
      if (code === 'KeyQ') this.toggleRecipeBookInHand();
      if (code === 'Digit4') this.equipLeftHand('parcel_box');
      if (code === 'Digit5') this.equipLeftHand('watering_can');
      if (code === 'Digit6' || code === 'Numpad6') this.unequipHandItems();
      if (
        (code === 'ControlLeft' || code === 'ControlRight') &&
        !this.body.isMounted &&
        this.waterZone !== 'deep'
      ) {
        if (this.crouchToggled) {
          this.crouchToggled = false;
          this.ctrlConsumedUntoggle = true;
          this.ctrlHeldToCrouch = false;
        } else {
          this.ctrlConsumedUntoggle = false;
          this.ctrlHeldToCrouch = true;
          this.ctrlPressStartMs = performance.now();
        }
        this.emitHud();
      }
      if (
        matchesKeybind(code, this.keybinds, 'toggleCamera') &&
        !e.repeat &&
        this.canToggleCameraPerspective()
      ) {
        this.toggleCameraPerspective();
      }
    }
    this.keysHeld.add(code);
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keysHeld.delete(e.code);
    if (e.code === 'ControlLeft' || e.code === 'ControlRight') {
      const otherCtrlHeld =
        (e.code === 'ControlLeft' && this.keysHeld.has('ControlRight')) ||
        (e.code === 'ControlRight' && this.keysHeld.has('ControlLeft'));
      if (!otherCtrlHeld) {
        if (
          this.mode === 'playing' &&
          !this.body.isMounted &&
          this.waterZone !== 'deep' &&
          !this.ctrlConsumedUntoggle &&
          this.ctrlHeldToCrouch
        ) {
          const heldMs = performance.now() - this.ctrlPressStartMs;
          if (heldMs < 350) {
            this.crouchToggled = true;
          }
        }
        this.ctrlHeldToCrouch = false;
        this.ctrlConsumedUntoggle = false;
        this.emitHud();
      }
    }
  };

  private handleWindowBlur = () => {
    this.keysHeld.clear();
    this.ctrlHeldToCrouch = false;
    this.ctrlConsumedUntoggle = false;
    this.resetTouchInputs();
    this.isDraggingLook = false;
  };

  private handleVisibility = () => {
    if (document.hidden) {
      this.keysHeld.clear();
      this.ctrlHeldToCrouch = false;
      this.ctrlConsumedUntoggle = false;
      this.resetTouchInputs();
      this.isDraggingLook = false;
    }
  };

  private handlePointerLockChange = () => {
    this.isPointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.emitHud();
  };

  private handleContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private updateBackpackNdcFromClient(clientX: number, clientY: number) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    this.backpackMouseNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.backpackMouseNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  }

  private handleCanvasTouchStart = (e: TouchEvent) => {
    this.lastTouchEventTime = performance.now();
    this.notifyControlActivity('touch');
    if (
      this.uiModalBlocked ||
      this.mode !== 'playing' ||
      this.blackCutscene.active ||
      this.amanitaStaging.active ||
      this.studyPickupAnimTimer > 0 ||
      this.activeStation !== 'none' ||
      this.activeDialogue !== null ||
      this.activeOverlay !== 'none'
    ) {
      return;
    }
    if (e.target instanceof Element && e.target.closest('[data-touch-control="true"]')) {
      return;
    }
    e.preventDefault();
    this.audio.startAmbience();

    if (this.wakeCutscene.active) {
      this.skipWakeCutscene();
      return;
    }

    if (this.crystalFocusPhase !== 'idle') {
      if (this.crystalFocusPhase === 'inspecting' || this.crystalFocusPhase === 'rising') {
        this.closeTownCrystalsInspect();
      }
      return;
    }

    let touch: Touch | null = null;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const candidate = e.changedTouches[i];
      if (
        candidate.target instanceof Element &&
        candidate.target.closest('[data-touch-control="true"]')
      ) {
        continue;
      }
      touch = candidate;
      break;
    }
    if (!touch) return;

    if (this.mirrorFocusPhase !== 'idle') {
      if (this.activeLookTouchId === null) {
        this.activeLookTouchId = touch.identifier;
        this.lastLookTouchX = touch.clientX;
        this.lastLookTouchY = touch.clientY;
        this.lookTouchStartX = touch.clientX;
        this.lookTouchStartY = touch.clientY;
        this.lookTouchMoved = false;
      }
      return;
    }

    if (this.backpackPhase !== 'closed') {
      this.backpackSelectionMode = 'pointer';
      this.activeLookTouchId = touch.identifier;
      this.lookTouchStartX = touch.clientX;
      this.lookTouchStartY = touch.clientY;
      this.lookTouchMoved = false;
      this.updateBackpackNdcFromClient(touch.clientX, touch.clientY);
      if (this.backpackPhase === 'open') {
        this.updateBackpackHover();
      }
      return;
    }

    if (this.activeLookTouchId === null) {
      this.activeLookTouchId = touch.identifier;
      this.lastLookTouchX = touch.clientX;
      this.lastLookTouchY = touch.clientY;
      this.lookTouchStartX = touch.clientX;
      this.lookTouchStartY = touch.clientY;
      this.lookTouchMoved = false;
    }
  };

  private handleCanvasTouchMove = (e: TouchEvent) => {
    this.lastTouchEventTime = performance.now();
    if (this.activeLookTouchId === null) return;
    let tracked: Touch | null = null;
    for (let i = 0; i < e.touches.length; i++) {
      if (e.touches[i].identifier === this.activeLookTouchId) {
        tracked = e.touches[i];
        break;
      }
    }
    if (!tracked) return;
    e.preventDefault();

    if (Math.hypot(tracked.clientX - this.lookTouchStartX, tracked.clientY - this.lookTouchStartY) > 10) {
      this.lookTouchMoved = true;
    }

    if (this.backpackPhase !== 'closed') {
      this.updateBackpackNdcFromClient(tracked.clientX, tracked.clientY);
      if (this.backpackPhase === 'open') {
        this.updateBackpackHover();
      }
      return;
    }

    if (this.mirrorFocusPhase !== 'idle') {
      const mdx = tracked.clientX - this.lastLookTouchX;
      this.lastLookTouchX = tracked.clientX;
      this.lastLookTouchY = tracked.clientY;
      this.mirrorSpinOffset += mdx * 0.011;
      return;
    }

    const dx = tracked.clientX - this.lastLookTouchX;
    const dy = tracked.clientY - this.lastLookTouchY;
    this.lastLookTouchX = tracked.clientX;
    this.lastLookTouchY = tracked.clientY;
    const sens = 0.0042;
    this.pendingYawDelta -= dx * sens;
    this.pendingPitchDelta -= dy * sens;
  };

  private handleCanvasTouchEnd = (e: TouchEvent) => {
    this.lastTouchEventTime = performance.now();
    if (this.activeLookTouchId === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === this.activeLookTouchId) {
        if (this.mirrorFocusPhase !== 'idle') {
          this.activeLookTouchId = null;
          break;
        }
        if (this.backpackPhase === 'open' && !this.lookTouchMoved) {
          this.updateBackpackNdcFromClient(t.clientX, t.clientY);
          this.updateBackpackHover();
          this.handleBackpackClickSelection();
        } else if (
          this.backpackPhase === 'closed' &&
          !this.lookTouchMoved &&
          !this.wakeCutscene.active
        ) {
          if (this.polaroidViewfinderActive) {
            this.capturePolaroidPhoto();
          } else if (
            ((this.leftHandItem === 'bestiary' &&
              (this.bestiaryBookPhase === 'open' || this.bestiaryBookPhase === 'closed')) ||
              (this.leftHandItem === 'recipe_book' &&
                (this.recipeBookPhase === 'open' || this.recipeBookPhase === 'closed'))) &&
            this.handleBookClick(t.clientX, t.clientY)
          ) {
            // handled 3D book touch click
          } else {
            this.tryDirectTapOnCabinProp(t.clientX, t.clientY);
          }
        }
        this.activeLookTouchId = null;
        break;
      }
    }
  };

  private handleWheel = (e: WheelEvent) => {
    if (
      this.mode !== 'playing' ||
      this.blackCutscene.active ||
      this.amanitaStaging.active ||
      this.wakeCutscene.active ||
      this.studyPickupAnimTimer > 0 ||
      this.activeStation !== 'none' ||
      this.activeDialogue !== null ||
      this.activeOverlay !== 'none' ||
      this.backpackPhase !== 'closed' ||
      this.mirrorFocusPhase !== 'idle'
    ) {
      return;
    }
    if (this.polaroidViewfinderActive) {
      e.preventDefault();
      this.adjustPolaroidZoom(e.deltaY < 0 ? 1 : -1);
      return;
    }
    if (
      this.leftHandItem === 'bestiary' &&
      this.bestiaryBookPhase === 'open' &&
      this.bestiaryFlipProgress <= 0
    ) {
      e.preventDefault();
      this.stepBestiaryPage(e.deltaY > 0 ? 1 : -1);
      return;
    }
    if (
      this.leftHandItem === 'recipe_book' &&
      this.recipeBookPhase === 'open' &&
      this.recipeBookFlipProgress <= 0
    ) {
      e.preventDefault();
      this.stepRecipeBookPage(e.deltaY > 0 ? 1 : -1);
      return;
    }
    if (this.isThirdPersonCameraActive()) {
      e.preventDefault();
      this.thirdPersonTargetDist = stepThirdPersonZoom(this.thirdPersonTargetDist, e.deltaY);
    }
  };

  private handleMouseDown = (e: MouseEvent) => {
    if (performance.now() - this.lastTouchEventTime < 700) return;
    this.notifyControlActivity('pc');
    if (
      this.mode !== 'playing' ||
      this.blackCutscene.active ||
      this.amanitaStaging.active ||
      this.studyPickupAnimTimer > 0 ||
      this.activeStation !== 'none' ||
      this.activeDialogue !== null ||
      this.activeOverlay !== 'none'
    )
      return;
    if (this.backpackPhase !== 'closed') {
      if (e.button === 0 && this.backpackPhase === 'open') {
        this.backpackSelectionMode = 'pointer';
        this.updateBackpackNdcFromClient(e.clientX, e.clientY);
        this.updateBackpackHover();
        this.handleBackpackClickSelection();
      }
      return;
    }
    this.audio.startAmbience();
    if (this.wakeCutscene.active) {
      if (e.button === 0) {
        e.preventDefault();
        this.skipWakeCutscene();
      }
      return;
    }
    if (this.mirrorFocusPhase !== 'idle') {
      e.preventDefault();
      if (e.button === 0) {
        this.isDraggingLook = true;
      }
      return;
    }
    if (this.crystalFocusPhase !== 'idle') {
      e.preventDefault();
      return;
    }
    if (this.polaroidViewfinderActive) {
      if (e.button === 0) {
        e.preventDefault();
        this.capturePolaroidPhoto();
      } else if (e.button === 2) {
        e.preventDefault();
        this.closePolaroidViewfinder(true);
      }
      return;
    }
    if (e.button === 2) {
      e.preventDefault();
      if (
        this.leftHandItem === 'bestiary' &&
        (this.bestiaryBookPhase === 'open' || this.bestiaryBookPhase === 'opening')
      ) {
        if (this.bestiaryLastSpread > 0 && this.bestiaryBookPhase === 'open') {
          this.jumpBestiaryToSpread(0);
        } else {
          this.closeBestiaryBook(false);
        }
        return;
      }
      if (
        this.leftHandItem === 'recipe_book' &&
        (this.recipeBookPhase === 'open' || this.recipeBookPhase === 'opening')
      ) {
        if (this.recipeBookLastSpread > 0 && this.recipeBookPhase === 'open') {
          this.jumpRecipeBookToSpread(0);
        } else {
          this.closeRecipeBook(false);
        }
        return;
      }
      this.toggleLanternMode();
      return;
    }
    if (
      e.button === 0 &&
      canTriggerWithLeftClick('book') &&
      ((this.leftHandItem === 'bestiary' &&
        (this.bestiaryBookPhase === 'closed' || this.bestiaryBookPhase === 'open')) ||
        (this.leftHandItem === 'recipe_book' &&
          (this.recipeBookPhase === 'closed' || this.recipeBookPhase === 'open')))
    ) {
      if (this.handleBookClick(e.clientX, e.clientY)) {
        return;
      }
    }
    if (
      e.button === 0 &&
      this.jumpscareTimer <= 0 &&
      this.roadGiantState.phase === 'idle' &&
      !this.polaroidViewfinderActive &&
      this.polaroidEquipPhase === 'stored' &&
      this.isHoldingPolaroidFilm()
    ) {
      const clickedShelfSlot = !this.isPointerLocked
        ? this.resolvePolaroidFilmShelfSlotAtClientPoint(e.clientX, e.clientY)
        : null;
      if (
        clickedShelfSlot !== null ||
        canLeftClickStorePolaroidFilmOnShelf({
          holdingPolaroidFilm: true,
          isMounted: this.body.isMounted,
          hasOrderBoardTarget: Boolean(this.activeOrderBoardTarget),
          shelfTarget: this.activeShelfTarget,
          modalBlocked: false,
        })
      ) {
        e.preventDefault();
        this.placeHeldPolaroidFilmOnShelf(
          clickedShelfSlot !== null ? clickedShelfSlot : this.activeShelfTarget?.slotIndex
        );
        return;
      }
    }
    if (
      e.button === 0 &&
      canTriggerWithLeftClick('dragonfly') &&
      !this.body.isMounted &&
      this.activeInteractable?.kind === 'dragonfly' &&
      this.jumpscareTimer <= 0 &&
      this.roadGiantState.phase === 'idle' &&
      !this.polaroidViewfinderActive &&
      this.polaroidEquipPhase === 'stored'
    ) {
      e.preventDefault();
      this.petDragonfly();
      if (this.getActiveControlMode() === 'pc' && !this.isPointerLocked) {
        this.requestPointerLock();
      }
      return;
    }
    this.isDraggingLook = true;
    if (this.getActiveControlMode() === 'pc') {
      this.requestPointerLock();
    }
  };

  private handleMouseUp = () => {
    this.isDraggingLook = false;
  };

  private handleMouseMove = (e: MouseEvent) => {
    if (performance.now() - this.lastTouchEventTime < 700) return;
    if (
      this.mode !== 'playing' ||
      this.activeStation !== 'none' ||
      this.activeDialogue !== null ||
      this.activeOverlay !== 'none'
    )
      return;
    if (this.backpackPhase !== 'closed') {
      this.backpackSelectionMode = 'pointer';
      this.updateBackpackNdcFromClient(e.clientX, e.clientY);
      if (this.backpackPhase === 'open') {
        this.updateBackpackHover();
      }
      return;
    }
    if (this.mirrorFocusPhase !== 'idle') {
      if (this.isDraggingLook) {
        this.mirrorSpinOffset += e.movementX * 0.0085;
      }
      return;
    }
    if (this.isPointerLocked || this.isDraggingLook) {
      const sens = 0.0024;
      this.pendingYawDelta -= e.movementX * sens;
      this.pendingPitchDelta -= e.movementY * sens;
    }
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.webglContextLost = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.audio.silenceDragonflyFlightAudio();
  };

  private handleContextRestored = () => {
    if (this.disposed) return;
    this.webglContextLost = false;
    this.mirrorLastActive = false;
    this.lastTimestamp = performance.now();
    this.handleResize();
    this.updateAtmosphere(0.016);
    if (this.isSoftwareGl) {
      this.scheduleAfterDraw();
    } else {
      this.frameId = requestAnimationFrame(this.loop);
    }
  };

  private isCameraInsideCabin(): boolean {
    if (this.mode !== 'playing') return false;
    const baseY = groundHeightAt(CABIN_CENTER.x, CABIN_CENTER.z);
    return (
      Math.abs(this.camera.position.x - CABIN_CENTER.x) < 3.4 &&
      Math.abs(this.camera.position.z - CABIN_CENTER.z) < 3.4 &&
      this.camera.position.y >= baseY &&
      this.camera.position.y < baseY + 4.5
    );
  }

  /**
   * Computes the visual height offset from terrain ground (body.y = 0) up to the raised wooden
   * cabin floor (+0.20m) or porch deck (+0.18m) so camera and mirrored avatar feet sit flush on
   * the planks without altering groundHeightAt physics or double-lifting when jumping/on the bed.
   */
  private getTargetCabinFloorLift(): number {
    if (this.body.isMounted) return 0;
    const dx = Math.abs(this.body.x - CABIN_CENTER.x);
    const dz = this.body.z - CABIN_CENTER.z;
    const inCabin = dx <= 3.55 && Math.abs(dz) <= 3.55;
    const onPorch = !inCabin && dx <= 3.65 && dz > 3.55 && dz <= 5.25;
    if (!inCabin && !onPorch) return 0;
    const groundY = groundHeightAt(CABIN_CENTER.x, CABIN_CENTER.z);
    // Do not double-lift while climbing the bunk ladder or standing on the upper bunk mattress
    if (this.body.y > groundY + 0.55) return 0;
    const deckTopY = groundY + (inCabin ? CABIN_MIRROR_LOCAL.y : 0.18);
    return Math.max(0, deckTopY - this.body.y);
  }

  private syncPs1LightUniforms(cam: THREE.Camera = this.camera, forceInsideCabin?: boolean) {
    const viewMatrix = cam.matrixWorldInverse;

    this._v1.set(0, 1, 0).transformDirection(viewMatrix).normalize();
    this.ps1Uniforms.uHemiViewDir.value.copy(this._v1);
    this.ps1Uniforms.uHemiSkyColor.value.copy(this.hemiLight.color);
    this.ps1Uniforms.uHemiGroundColor.value.copy(this.hemiLight.groundColor);
    this.ps1Uniforms.uHemiIntensity.value = this.hemiLight.intensity;

    this._sunDir.copy(this.sunLight.position).normalize().transformDirection(viewMatrix).normalize();
    this.ps1Uniforms.uSunViewDir.value.copy(this._sunDir);
    this.ps1Uniforms.uSunColor.value.copy(this.sunLight.color);
    this.ps1Uniforms.uSunIntensity.value = this.sunLight.intensity;

    this._v1.copy(this.playerLanternLight.position).applyMatrix4(viewMatrix);
    this.ps1Uniforms.uLanternViewPos.value.copy(this._v1);
    this.ps1Uniforms.uLanternColor.value.copy(this.playerLanternLight.color);
    this.ps1Uniforms.uLanternIntensity.value = this.playerLanternLight.intensity;
    this.ps1Uniforms.uLanternRadius.value = this.playerLanternLight.distance;

    // Inside cabin: central ceiling lamp + warm hearth, candles & window sky bounce lights illuminate PS1 Gouraud interior
    const activeLightPool = (forceInsideCabin ?? this.isCameraInsideCabin())
      ? this.world.cabinLights
      : this.world.ambientLights;

    // Select closest lights capped by graphics preset without per-frame allocations
    const quality = this.settings.graphicsQuality ?? 'high';
    const maxLights = Math.min(
      PS1_WORLD_LIGHT_COUNT,
      GRAPHICS_QUALITY_PRESETS[quality].maxWorldLights
    );
    this.ps1Uniforms.uMaxWorldLights.value = maxLights;

    const topLights = this._topLights;
    const topDistSq = this._topLightDistSq;
    let selectedCount = 0;

    for (let i = 0; i < activeLightPool.length; i++) {
      const pl = activeLightPool[i];
      pl.getWorldPosition(this._v2);
      const distSq = this._v2.distanceToSquared(this.camera.position);

      if (selectedCount < maxLights || distSq < topDistSq[selectedCount - 1]) {
        let insertAt = selectedCount < maxLights ? selectedCount : maxLights - 1;
        while (insertAt > 0 && distSq < topDistSq[insertAt - 1]) {
          topLights[insertAt] = topLights[insertAt - 1];
          topDistSq[insertAt] = topDistSq[insertAt - 1];
          insertAt--;
        }
        topLights[insertAt] = pl;
        topDistSq[insertAt] = distSq;
        if (selectedCount < maxLights) {
          selectedCount++;
        }
      }
    }

    for (let i = 0; i < PS1_WORLD_LIGHT_COUNT; i++) {
      const pl = i < selectedCount ? topLights[i] : null;
      if (pl) {
        pl.getWorldPosition(this._v2).applyMatrix4(viewMatrix);
        this.ps1Uniforms.uWorldLightViewPos.value[i].copy(this._v2);
        this.ps1Uniforms.uWorldLightColors.value[i].copy(pl.color);
        this.ps1Uniforms.uWorldLightIntensities.value[i] = pl.intensity;
        this.ps1Uniforms.uWorldLightRadii.value[i] = pl.distance;
        topLights[i] = null;
      } else {
        this.ps1Uniforms.uWorldLightIntensities.value[i] = 0;
        this.ps1Uniforms.uWorldLightRadii.value[i] = 0;
      }
    }
  }

  private loop = (timestamp: number) => {
    if (this.disposed || this.webglContextLost) return;

    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    const safeRawDt = Number.isFinite(rawDt) && rawDt > 0 ? rawDt : 0.016;
    const dt = Math.min(Math.max(safeRawDt, 0.001), 0.05);
    const activeSimulation = this.mode === 'playing' || this.mode === 'title';

    if (activeSimulation) {
      this.elapsed += dt;
      this.ps1Uniforms.uTime.value = this.elapsed;
      this.updateWorldAnimations(dt);
      this.updateParticles(dt);
    }

    if (this.mode === 'title') {
      const titlePose = computeTitleOrbitCameraPose(
        this.elapsed,
        groundHeightAt(CABIN_CENTER.x, CABIN_CENTER.z)
      );
      this.camera.position.set(titlePose.x, titlePose.y, titlePose.z);
      this.camera.lookAt(titlePose.lookAtX, titlePose.lookAtY, titlePose.lookAtZ);
      this.camera.updateMatrixWorld();
      this.playerLanternLight.position.set(0, 2.2, 5.2);
      this.playerLanternLight.intensity = 2.6;
      this.activeLightningFlash = 0;
      this.rainLines.visible = false;
      this.snowPoints.visible = false;
      this.boltLines.visible = false;
      this.audio.silenceDragonflyFlightAudio();
    } else if (this.mode === 'playing') {
      this.stepGameplay(dt);
    } else {
      this.activeLightningFlash = 0;
      this.audio.silenceDragonflyFlightAudio();
    }

    if (activeSimulation) {
      this.updateAtmosphere(dt);
    }
    this.stepCoopSync(dt);
    this.renderMirrorReflectionPass();
    this.prepareProtagonistForMainPass();
    this.syncPs1LightUniforms();

    const readingOpenBook =
      this.mode === 'playing' &&
      !this.wakeCutscene.active &&
      this.mirrorFocusPhase === 'idle' &&
      this.backpackPhase === 'closed' &&
      !this.polaroidViewfinderActive &&
      this.isReadingOpenBookNow();

    const thirdPersonNow = this.isThirdPersonCameraActive();
    const hasViewmodelInPass1 =
      this.mode === 'playing' &&
      !thirdPersonNow &&
      !this.wakeCutscene.active &&
      this.mirrorFocusPhase === 'idle' &&
      this.backpackPhase !== 'opening' &&
      this.backpackPhase !== 'open' &&
      !readingOpenBook &&
      !this.polaroidViewfinderActive &&
      (this.studyPickupAnimTimer > 0 ||
        this.polaroidReloadTimer > 0 ||
        this.polaroidEquipPhase === 'raising' ||
        this.polaroidEquipPhase === 'lowering' ||
        this.polaroidDevelopTimer > 0 ||
        this.wearingRaincoat ||
        this.wearingMushroomCoat ||
        (!this.body.isMounted &&
          (this.isCarryingBox() ||
            this.isHoldingPotion() ||
            this.isHoldingEmptyFlask() ||
            this.isHoldingIngredient() ||
            this.isHoldingWateringCan() ||
            this.isHoldingWaterBucket() ||
            this.isHoldingPolaroidFilm() ||
            this.leftHandItem === 'bestiary' ||
            this.leftHandItem === 'recipe_book')));

    // Pass 1: Render low-res PS1 3D world + carried item viewmodel (1st-person only; 3rd-person shows held item in hand)
    this.renderer.setRenderTarget(this.ps1RenderTarget);
    this.renderer.clear();
    this.renderer.render(this.scene, this.camera);
    if (hasViewmodelInPass1) {
      this.renderer.clearDepth();
      this.renderer.render(this.viewmodel.scene, this.viewmodel.camera);
    }

    // Pass 2: Fullscreen Bayer 4x4 ordered dithering + 15-bit RGB quantization to screen
    this.renderer.setRenderTarget(null);
    this.renderer.clear();
    this.renderer.render(this.ps1PostPass.scene, this.ps1PostPass.camera);

    // Pass 3: Render opened 3D book (Bestiary or Recipe Book) directly at viewport sharpness
    if (readingOpenBook) {
      this.renderer.clearDepth();
      this.renderer.render(this.viewmodel.scene, this.viewmodel.camera);
    }

    if (this.isSoftwareGl) {
      this.scheduleAfterDraw();
    } else {
      this.frameId = requestAnimationFrame(this.loop);
    }
  };

  private scheduleAfterDraw() {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(() => {
          this.loop(performance.now());
        }, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateAtmosphere(dt: number) {
    // Neblina e iluminação do ciclo dia/noite combinadas com as 4 estações do ano
    const seasonState = evaluateSeasonState(this.day, this.hourFloat);
    this.ps1Uniforms.uSeasonWeights.value.set(
      seasonState.weights.spring,
      seasonState.weights.summer,
      seasonState.weights.autumn,
      seasonState.weights.winter
    );
    this.ps1Uniforms.uSnowCoverage.value = seasonState.snowCoverage;
    const quality = this.settings.graphicsQuality ?? 'high';
    const qualityPreset = GRAPHICS_QUALITY_PRESETS[quality];
    const particleDensity = quality === 'low' ? 0 : quality === 'medium' ? 0.55 : 1;
    const insideCabin = this.isCameraInsideCabin();
    this.world.syncSeasonalWorldVisuals(
      seasonState,
      this.elapsed,
      this.body.x,
      this.body.z,
      particleDensity,
      insideCabin
    );

    const atmo = computeAtmosphere(this.hourFloat, seasonState);
    const rainActive = this.mode === 'playing' ? this.weatherState.rainIntensity : 0;
    const snowActive = this.mode === 'playing' ? (this.weatherState.snowIntensity ?? 0) : 0;
    const stormDarken = rainActive * 0.25;
    const flash = this.mode === 'playing' ? this.activeLightningFlash : 0;
    const isNearFlash = this.lightningKind === 'near';

    this._targetFogColor.setHex(atmo.fogHex);
    if (stormDarken > 0.01) {
      this._flashColor.setHex(0x060a16);
      this._targetFogColor.lerp(this._flashColor, stormDarken);
    } else if (snowActive > 0.02) {
      this._flashColor.setHex(0xc2d3e8);
      this._targetFogColor.lerp(this._flashColor, Math.min(0.42, snowActive * 0.42));
    }
    const inThreeKeysMist =
      this.mode === 'playing' && isPointInThreeKeysMist(this.body.x, this.body.z);
    if (inThreeKeysMist) {
      this._flashColor.setHex(0x6e8599);
      this._targetFogColor.lerp(this._flashColor, 0.28);
    }
    const targetFogNear = Math.max(1.4, atmo.fogNear - stormDarken * 0.6 - (inThreeKeysMist ? 0.55 : 0));
    const targetFogFar = Math.max(
      11.5,
      (atmo.fogFar * qualityPreset.fogFarScale - stormDarken * 4.5) * (inThreeKeysMist ? 0.68 : 1)
    );

    this._targetSkyColor.setHex(atmo.skyHex);
    if (stormDarken > 0.01) {
      this._flashColor.setHex(0x040712);
      this._targetSkyColor.lerp(this._flashColor, stormDarken);
    }

    // Transição suave (inclusive ao dormir na cama [E] para anoitecer e no amanhecer natural)
    if (!this._fogInitialized) {
      this._baseFogColor.copy(this._targetFogColor);
      this._baseSkyColor.copy(this._targetSkyColor);
      this._baseFogNear = targetFogNear;
      this._baseFogFar = targetFogFar;
      this._fogInitialized = true;
    } else {
      const fogBlend = 1 - Math.exp(-3.2 * Math.min(0.1, Math.max(0.001, dt)));
      this._baseFogColor.lerp(this._targetFogColor, fogBlend);
      this._baseSkyColor.lerp(this._targetSkyColor, fogBlend);
      this._baseFogNear += (targetFogNear - this._baseFogNear) * fogBlend;
      this._baseFogFar += (targetFogFar - this._baseFogFar) * fogBlend;
    }

    this.fog.color.copy(this._baseFogColor);
    this.fog.near = this._baseFogNear;
    this.fog.far = this._baseFogFar + flash * (isNearFlash ? 28 : 11);
    const desiredCamFar = Math.max(
      this.skyTitleState.active ? SKY_TITLE_DISTANCE + 30 : 24,
      this.fog.far + 8
    );
    if (Math.abs(this.camera.far - desiredCamFar) > 0.25) {
      this.camera.far = desiredCamFar;
      this.camera.updateProjectionMatrix();
    }
    (this.scene.background as THREE.Color).copy(this._baseSkyColor);

    if (flash > 0.005) {
      this._flashColor.setHex(isNearFlash ? 0xd9edff : 0x8aa8f0);
      this.fog.color.lerp(this._flashColor, Math.min(0.82, flash * (isNearFlash ? 0.78 : 0.48)));
      (this.scene.background as THREE.Color).lerp(
        this._flashColor,
        Math.min(0.92, flash * (isNearFlash ? 0.88 : 0.56))
      );
    }

    const celestialRadius = Math.min(122, desiredCamFar * 0.84);
    const celestialScale = celestialRadius / 122;
    const celestial = computeCelestialSkyPositions(this.hourFloat, celestialRadius);
    const activeSkyDir = celestial.sunPos.y >= 0 ? celestial.sunPos : celestial.moonPos;

    this.sunLight.color.setHex(atmo.sunColorHex);
    this.sunLight.intensity = atmo.sunIntensity;
    this.sunLight.position.set(
      activeSkyDir.x * 0.28,
      Math.max(8, activeSkyDir.y * 0.28),
      activeSkyDir.z * 0.28
    );

    this.hemiLight.color.setHex(atmo.hemiSkyHex);
    this.hemiLight.groundColor.setHex(atmo.hemiGroundHex);
    this.hemiLight.intensity = atmo.hemiIntensity;

    if (flash > 0.005) {
      this._flashColor.setHex(isNearFlash ? 0xdff2ff : 0x99b8ff);
      this.sunLight.color.lerp(this._flashColor, Math.min(1, flash * 1.1));
      this.sunLight.intensity += flash * (isNearFlash ? 2.65 : 0.92);
      this.sunLight.position.copy(this.lightningDir).multiplyScalar(32);

      this.hemiLight.color.lerp(this._flashColor, Math.min(1, flash * 0.9));
      this.hemiLight.intensity += flash * (isNearFlash ? 0.95 : 0.42);
    }

    const rainVal = this.mode === 'playing' ? this.weatherState.rainIntensity : 0;
    const targetLampBrightness = this.cabinLampOn ? 1 : 0;
    this.cabinLampBrightness +=
      (targetLampBrightness - this.cabinLampBrightness) * (1 - Math.exp(-6.2 * dt));
    if (Math.abs(targetLampBrightness - this.cabinLampBrightness) < 0.004) {
      this.cabinLampBrightness = targetLampBrightness;
    }

    const cabinLighting = computeCabinLightingProfile(
      insideCabin,
      this.sunLight.intensity,
      this.hemiLight.intensity,
      rainVal,
      true
    );
    const cabinBalance = computeCabinLightDayNightBalance(this.hourFloat, rainVal);
    const cabinLampFlicker = 0.96 + Math.sin(this.elapsed * 7.5) * 0.04;
    const lampTimeScale = 0.88 + cabinBalance.nightFactor * 0.22;
    this.world.cabinLight.intensity =
      cabinLighting.cabinLampIntensity * this.cabinLampBrightness * cabinLampFlicker * lampTimeScale +
      (this.wakeCutscene.active ? this.wakeCutsceneHud.wakeLightBoost * 0.85 : 0);
    this.sunLight.intensity = cabinLighting.sunIntensity;
    this.hemiLight.intensity = cabinLighting.hemiIntensity;
    if (insideCabin) {
      this.fog.near = Math.max(this.fog.near, 7.5);
    }

    const dxCabin = this.camera.position.x - CABIN_CENTER.x;
    const dzCabin = this.camera.position.z - CABIN_CENTER.z;
    const cabinDistSq = dxCabin * dxCabin + dzCabin * dzCabin;
    const nearCabin = insideCabin || cabinDistSq < 8.5 * 8.5;
    const cabinDetailDist = Math.min(26, desiredCamFar);
    this.world.cabinInteriorDetailGroup.visible =
      insideCabin || cabinDistSq < cabinDetailDist * cabinDetailDist;
    this.world.cabinDecor.updateCabinAtmosphere({
      dt,
      elapsed: this.elapsed,
      hourFloat: this.hourFloat,
      rainIntensity: rainVal,
      lightningFlash: flash,
      isInCabin: nearCabin,
      animateProps: insideCabin || cabinDistSq < 38 * 38,
      lampBrightness: this.cabinLampBrightness,
      cauldronActive: this.cauldronIngredients.length > 0,
      hearthLit: isCabinHearthLit(this.cabinFireState),
    });
    syncCabinDoorCollider(
      this.cabinDoorCollider,
      this.world.cabinDecor.getDoorOpenProgress()
    );

    const townCullDist = desiredCamFar + TOWN_HALF_EXTENT + 12;
    const townCullDistSq = townCullDist * townCullDist;
    this.world.townGroups.forEach((townGroup, townId) => {
      const center = TOWN_CENTER_BY_ID[townId];
      const dx = this.camera.position.x - center.x;
      const dz = this.camera.position.z - center.z;
      townGroup.visible = dx * dx + dz * dz <= townCullDistSq;
    });

    const starOpacity =
      atmo.starAlpha * Math.max(0.06, 1 - this.weatherState.rainIntensity * 0.94);
    this.world.starsUniforms.uTime.value = this.elapsed;
    this.world.starsUniforms.uOpacity.value = starOpacity;
    this.world.starsPoints.visible = starOpacity > 0.015;
    this.world.starsPoints.position.set(this.camera.position.x, 0, this.camera.position.z);
    this.world.starsPoints.scale.setScalar((desiredCamFar * 0.86) / 145);

    // Position & billboard artisanal pixel-art Sun & Moon around the camera sky dome
    this.world.syncCelestialSprites({
      sunElevationY: celestial.sunPos.y,
      day: this.day,
      elapsed: this.elapsed,
      rainIntensity: this.mode === 'playing' ? this.weatherState.rainIntensity : 0,
    });

    this.world.sunGroup.position.set(
      this.camera.position.x + celestial.sunPos.x,
      celestial.sunPos.y,
      this.camera.position.z + celestial.sunPos.z
    );
    this.world.sunGroup.scale.setScalar(celestialScale);
    this.world.sunGroup.visible = celestial.sunVisible;
    if (celestial.sunVisible) {
      this.world.sunGroup.lookAt(this.camera.position);
    }

    this.world.moonGroup.position.set(
      this.camera.position.x + celestial.moonPos.x,
      celestial.moonPos.y,
      this.camera.position.z + celestial.moonPos.z
    );
    this.world.moonGroup.scale.setScalar(celestialScale);
    this.world.moonGroup.visible = celestial.moonVisible;
    if (celestial.moonVisible) {
      this.world.moonGroup.lookAt(this.camera.position);
    }

    const nightFactor = Math.min(1, Math.max(atmo.starAlpha, computeNightEscalation(this.hourFloat, 1)));
    const particlesOn = qualityPreset.secondaryParticles;
    const fireflySeason = evaluateSeasonalFaunaBehavior('fireflies', seasonState, this.hourFloat);
    const butterflySeason = evaluateSeasonalFaunaBehavior('dayButterflies', seasonState, this.hourFloat);

    this.world.firefliesUniforms.uTime.value = this.elapsed;
    this.world.firefliesUniforms.uNightFactor.value = nightFactor * fireflySeason.activeFactor;
    this.world.firefliesUniforms.uPixelRatio.value = 1;
    this.world.firefliesPoints.visible =
      particlesOn && fireflySeason.visible && nightFactor > 0.015;

    const precipIntensity =
      this.mode === 'playing'
        ? Math.max(this.weatherState.rainIntensity, this.weatherState.snowIntensity ?? 0)
        : 0;
    const dayButterflyVisibility =
      computeDayButterflyVisibility(nightFactor, precipIntensity) * butterflySeason.activeFactor;
    this.world.dayButterfliesUniforms.uTime.value = this.elapsed;
    this.world.dayButterfliesUniforms.uDayFactor.value = dayButterflyVisibility;
    this.world.dayButterfliesUniforms.uPixelRatio.value = 1;
    const butterfliesVisible =
      particlesOn && butterflySeason.visible && dayButterflyVisibility > 0.015;
    this.world.dayButterfliesMesh.visible = butterfliesVisible;
    this.world.dayButterfliesGlowPoints.visible = butterfliesVisible;
    this.particlePoints.visible = particlesOn;

    const signTick = Math.floor(this.elapsed * 2.5);
    const lanternProfile =
      this.mode === 'playing'
        ? getLanternLightProfile(
            this.lanternMode,
            this.lanternOil,
            atmo.lanternWarmth,
            false,
            getLanternDrainMultiplier(this.upgrades),
            this.upgrades.lanternLevel,
            this.settings.language
          )
        : null;

    for (const sp of this.world.signposts) {
      const distToSign =
        this.mode === 'playing'
          ? Math.hypot(
              this.playerLanternLight.position.x - sp.x,
              this.playerLanternLight.position.y - sp.interactable.y,
              this.playerLanternLight.position.z - sp.z
            )
          : 999;
      const { targetReveal, revealSpeed } = lanternProfile
        ? computeSignLanternRevealTarget(
            distToSign,
            lanternProfile.effectiveState,
            lanternProfile.radius
          )
        : { targetReveal: 0, revealSpeed: 3.2 };
      sp.revealProgress = stepSignRevealProgress(sp.revealProgress, targetReveal, dt, revealSpeed);
      sp.refreshSign(
        atmo.nightBlueFogFactor > 0.2 && sp.inFogZone,
        signTick,
        sp.revealProgress,
        this.settings.language
      );
    }
  }

  private updateWorldAnimations(dt: number) {
    if (this.wellCrankAnimTimer > 0) {
      this.wellCrankAnimTimer = Math.max(0, this.wellCrankAnimTimer - dt);
      const progress = 1 - this.wellCrankAnimTimer / this.wellCrankAnimDuration;
      this.world.syncWaterWell(
        this.dragonflyCare.wellBucketState,
        this.wellCrankAnimKind,
        progress
      );
      if (this.wellCrankAnimTimer <= 0) {
        this.wellCrankAnimKind = 'none';
        this.world.syncWaterWell(this.dragonflyCare.wellBucketState);
      }
    }

    const localRidingDragonfly = this.body.isMounted && this.activeMountKind === 'dragonfly';
    const remoteRidingDragonfly =
      Boolean(this.remoteCurrentState) &&
      (this.remoteCurrentState?.mountKind ?? (this.remoteCurrentState?.mounted ? 'dragonfly' : 'none')) === 'dragonfly';
    const dfActiveFlight = localRidingDragonfly || remoteRidingDragonfly;
    const groundRunMix = localRidingDragonfly ? this.dragonflyGroundRunBlend : 0;
    this.world.dragonflyWings.forEach((wing, i) => {
      const wp = computeDragonflyWingPose(dfActiveFlight, groundRunMix, this.elapsed, i);
      wing.rotation.z = wp.rotZ;
      wing.rotation.y = wp.rotY;
    });

    const moveSpeed = Math.hypot(this.body.vx, this.body.vz);
    for (const leg of this.world.dragonflyLegs) {
      const lp = computeDragonflyLegPose(
        dfActiveFlight,
        groundRunMix,
        this.body.walkDistance,
        moveSpeed,
        leg.index,
        leg.side
      );
      leg.hipPivot.rotation.x = lp.hipRotX;
      leg.hipPivot.rotation.z = lp.hipRotZ;
      leg.kneePivot.rotation.x = lp.kneeRotX;
    }

    if (this.dragonflyPetAnimTimer > 0) {
      this.dragonflyPetAnimTimer = Math.max(0, this.dragonflyPetAnimTimer - dt);
    }

    if (!dfActiveFlight) {
      // Grounded dismounted dragonfly rests quietly on its feet without hovering or sinking
      const petT = this.dragonflyPetAnimTimer > 0 ? 1 - this.dragonflyPetAnimTimer / 0.75 : 0;
      const petHop = this.dragonflyPetAnimTimer > 0 ? Math.abs(Math.sin(petT * Math.PI * 2)) * 0.08 : 0;
      const petSquish =
        this.dragonflyPetAnimTimer > 0 ? 1 + Math.abs(Math.sin(petT * Math.PI * 2)) * 0.05 : 1;
      this.world.dragonflyGroup.position.y = this.dragonflyParkBaseY + petHop;
      this.world.dragonflyGroup.scale.set(
        petSquish,
        1 / Math.sqrt(petSquish),
        petSquish
      );
    }

    // Co-op Giant Frog idle breathing / hopping pose animation (only when visible)
    if (this.world.giantFrog.group.visible) {
      const localRidingFrog = this.body.isMounted && this.activeMountKind === 'giant_frog';
      const remoteRidingFrog =
        Boolean(this.remoteCurrentState) && this.remoteCurrentState?.mountKind === 'giant_frog';
      if (localRidingFrog) {
        this.world.giantFrog.applyPose(
          computeGiantFrogAnimPose(
            this.elapsed,
            this.body.walkDistance,
            moveSpeed,
            true,
            !this.body.grounded,
            this.body.vy
          )
        );
      } else if (!remoteRidingFrog) {
        this.world.giantFrog.group.position.y = this.giantFrogParkBaseY;
        this.world.giantFrog.applyPose(
          computeGiantFrogAnimPose(this.elapsed, 0, 0, false, false, 0)
        );
      }
    }

    this.world.updateDragonflyEffects(dt);

    const qualityPreset = GRAPHICS_QUALITY_PRESETS[this.settings.graphicsQuality ?? 'high'];
    const seasonState = evaluateSeasonState(this.day, this.hourFloat);

    const faunaMaxDist = this.mode === 'title' ? 42 : this.camera.far + 10;
    // Forest wildlife roaming, hopping, owl head-swivels, and seasonal winter sheltering
    updateForestFaunaAnimations(
      this.world.critters,
      this.elapsed,
      dt,
      isDragonflyFlightWindow(this.hourFloat),
      this.world.sampleTerrainSurfaceY,
      this.body.x,
      this.body.z,
      faunaMaxDist,
      seasonState,
      this.hourFloat
    );
    // [Morcegos Noturnos] Atualiza voo circular e bater de asas dos morcegos na floresta apenas durante o jogo
    if (this.mode === 'playing') {
      this.updateWorldBatsAnimation(dt);
    }

    for (const vis of this.world.deliveryVisuals.values()) {
      if (vis.beacon.visible) {
        vis.beacon.rotation.y += dt * 1.8;
      }
    }
    updateTownVillagerRoutines(
      this.world.townResidents,
      dt,
      this.elapsed,
      this.body.x,
      this.body.z
    );
    const cauldronEval = this.getCachedCauldronEval(this.settings.language);
    const hearthLit = isCabinHearthLit(this.cabinFireState);
    const baseBrewY = this.cauldronIngredients.length === 0 ? 1.44 : 1.54;
    this.world.cauldronBrew.position.y = hearthLit
      ? baseBrewY + Math.sin(this.elapsed * 3.0) * 0.015
      : baseBrewY;
    this.world.updateCauldronParticles(
      dt,
      cauldronEval.state,
      cauldronEval.brewHex,
      hearthLit,
      this.world.cabinInteriorDetailGroup.visible && qualityPreset.secondaryParticles
    );
    const atmoForCampfires = computeAtmosphere(this.hourFloat, seasonState);
    this.world.updateCampfiresAnimation(
      dt,
      this.elapsed,
      Math.min(1, Math.max(0, atmoForCampfires.starAlpha)),
      this.body.x,
      this.body.z,
      this.camera.far + 16,
      qualityPreset.secondaryParticles
    );
    // Anima vitórias-régias, queda das frutas e partículas da flora
    this.world.updateFloraEffects(
      dt,
      this.elapsed,
      this.body.x,
      this.body.z,
      qualityPreset.secondaryParticles
    );
    this.world.updateLoreAtmosphere(
      dt,
      this.elapsed,
      this.body.x,
      this.body.z,
      Math.min(1, Math.max(0, atmoForCampfires.starAlpha)),
      qualityPreset.secondaryParticles
    );
    if (this.packingSealedFlashTimer > 0) {
      this.packingSealedFlashTimer = Math.max(0, this.packingSealedFlashTimer - dt);
      if (this.packingSealedFlashTimer === 0) {
        this.syncPackingCrateVisual(false);
      }
    }
  }

  // [Morcegos Noturnos] Mantém morcegos sobrevoando clareiras e hibernando no Inverno
  private updateWorldBatsAnimation(dt: number) {
    const seasonState = evaluateSeasonState(this.day, this.hourFloat);
    const batSeason = evaluateSeasonalFaunaBehavior('bat', seasonState, this.hourFloat);
    const duskOrNight = isNightPeriod(this.hourFloat) || this.hourFloat >= 17.5 || this.hourFloat < 6.5;
    const maxBatDist = this.camera.far + 10;
    const maxBatDistSq = maxBatDist * maxBatDist;
    const camX = this.camera.position.x;
    const camZ = this.camera.position.z;
    for (const bat of this.world.bats) {
      if (bat.cooldown > 0) {
        bat.cooldown = Math.max(0, bat.cooldown - dt);
        if (bat.cooldown === 0 && bat.captured) {
          bat.captured = false;
          bat.scaredTimer = 0;
          bat.group.visible = batSeason.visible;
        }
      }
      if (!batSeason.visible) {
        bat.group.visible = false;
        continue;
      }
      if (bat.captured || bat.cooldown > 0) continue;
      if (bat.scaredTimer > 0) {
        bat.scaredTimer = Math.max(0, bat.scaredTimer - dt);
      }
      const speedMult = (bat.scaredTimer > 0 ? 2.4 : duskOrNight ? 1.05 : 0.65) * batSeason.speedMult;
      bat.phase += dt * speedMult * 0.9;
      bat.x = bat.homeX + Math.cos(bat.phase) * bat.orbitRadius;
      bat.z = bat.homeZ + Math.sin(bat.phase) * bat.orbitRadius;
      const dx = bat.x - camX;
      const dz = bat.z - camZ;
      if (dx * dx + dz * dz > maxBatDistSq) {
        bat.group.visible = false;
        bat.interactable.x = bat.x;
        bat.interactable.z = bat.z;
        continue;
      }
      bat.group.visible = true;
      const hoverOffset =
        Math.sin(this.elapsed * 3.1 + bat.phase) * 0.14 +
        (duskOrNight ? -0.1 : 0.25) +
        (bat.scaredTimer > 0 ? 0.85 : 0);
      bat.y = bat.homeY + hoverOffset;
      bat.group.position.set(bat.x, bat.y, bat.z);
      bat.group.rotation.y = Math.atan2(-Math.sin(bat.phase), Math.cos(bat.phase));
      const flapSpeed = bat.scaredTimer > 0 ? 24 : 14;
      const flap = Math.sin(this.elapsed * flapSpeed + bat.phase) * 0.55;
      bat.wingL.rotation.z = flap;
      bat.wingR.rotation.z = -flap;
      bat.interactable.x = bat.x;
      bat.interactable.y = bat.y;
      bat.interactable.z = bat.z;
    }
  }

  private updateParticles(dt: number) {
    if (!GRAPHICS_QUALITY_PRESETS[this.settings.graphicsQuality ?? 'high'].secondaryParticles) {
      this.particlePoints.visible = false;
      return;
    }
    const hearthLit = isCabinHearthLit(this.cabinFireState);
    let dirty = false;
    let anyActive = false;
    for (let i = 0; i < this.particleCount; i++) {
      const idx = i * 3;
      if (this.particlePositions[idx + 1] < -100) {
        if (hearthLit) {
          this.respawnParticle(i, true);
          dirty = true;
          anyActive = true;
        }
        continue;
      }
      anyActive = true;
      dirty = true;
      this.particleAges[i] += dt;
      this.particlePositions[idx] += this.particleVelocities[idx] * dt;
      this.particlePositions[idx + 1] += this.particleVelocities[idx + 1] * dt;
      this.particlePositions[idx + 2] += this.particleVelocities[idx + 2] * dt;

      if (this.particleAges[i] > 5.0) {
        if (hearthLit) {
          this.respawnParticle(i, false);
        } else {
          this.particlePositions[idx + 1] = -999;
        }
      }
    }
    this.particlePoints.visible = anyActive;
    if (dirty) {
      this.particleGeo.attributes.position.needsUpdate = true;
    }
  }

  private placeBodyBesideBed() {
    const slot = this.getLocalWakeBunkSlot();
    const standPos = getWakeStandPos(slot);
    const targetY =
      slot === 'upper' && typeof standPos.y === 'number'
        ? standPos.y
        : floorHeightAt(standPos.x, standPos.z);
    this.body = {
      x: standPos.x,
      y: targetY,
      z: standPos.z,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: standPos.yaw,
      pitch: standPos.pitch,
      grounded: true,
      coyoteTimer: 0.1,
      jumpBufferTimer: 0,
      walkDistance: 0,
      isMounted: false,
    };
    this.lastStepDist = 0;
    this.cabinFloorCamLift = this.getTargetCabinFloorLift();
  }

  private startWakeCutscene() {
    this.wakeCutscene = {
      active: true,
      elapsed: 0,
      phase: 'sleeping',
      blinkCueCount: 0,
      standFootstepPlayed: false,
    };
    this.keysHeld.clear();
    this.jumpJustPressed = false;
    this.interactJustPressed = false;
    this.pendingYawDelta = 0;
    this.pendingPitchDelta = 0;
    this.resetTouchInputs();
    this.isDraggingLook = false;
    this.activePrompt = null;
    this.toastMessage = null;
    this.toastTimer = 0;
    this.hudEmitTimer = 0;
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }

    const initialPose = evaluateWakeCutscenePose(0, this.getLocalWakeBunkSlot());
    this.camera.position.set(
      initialPose.cameraPos.x,
      initialPose.cameraPos.y,
      initialPose.cameraPos.z
    );
    this.camera.rotation.set(
      initialPose.cameraEuler.pitch,
      initialPose.cameraEuler.yaw,
      initialPose.cameraEuler.roll,
      'YXZ'
    );
    this.camera.updateMatrixWorld();
    this.wakeCutsceneHud = {
      active: true,
      phase: initialPose.phase,
      eyelidOpen: initialPose.eyelidOpen,
      wakeLightBoost: initialPose.wakeLightBoost,
      fadeInAlpha: initialPose.fadeInAlpha,
      breathingOffset: initialPose.breathingOffset,
    };
  }

  private cancelWakeCutscene() {
    this.wakeCutscene = createInitialWakeCutsceneState();
    this.wakeCutsceneHud = createInactiveWakeCutsceneHud();
  }

  private finishWakeCutscene(skipped: boolean) {
    this.cancelWakeCutscene();
    this.placeBodyBesideBed();
    this.camera.position.set(
      this.body.x,
      this.body.y + this.cabinFloorCamLift + PLAYER_EYE_HEIGHT,
      this.body.z
    );
    this.camera.rotation.set(this.body.pitch, this.body.yaw, 0, 'YXZ');
    this.camera.updateMatrixWorld();

    this.keysHeld.clear();
    this.jumpJustPressed = false;
    this.interactJustPressed = false;
    this.useOilFlaskJustPressed = false;
    this.useSoundFlaskJustPressed = false;
    this.useSweetJustPressed = false;
    this.useSprintTonicJustPressed = false;
    this.useHotTeaJustPressed = false;
    this.useWarmElixirJustPressed = false;
    this.pendingYawDelta = 0;
    this.pendingPitchDelta = 0;
    this.resetTouchInputs();
    this.isDraggingLook = false;

    if (skipped) {
      this.audio.playFootstep('wood', 0.85);
    }

    const toast =
      this.wakeCutsceneToastOverride ??
      this.t(
        'Início da Tarde: colete ingredientes, cuide dos canteiros e descanse na cama ao anoitecer para aceitar pedidos.',
        'Early Afternoon: gather ingredients, tend your garden beds, and rest in bed at dusk to take orders.'
      );
    this.wakeCutsceneToastOverride = null;
    this.showToast(toast);
    if (this.pendingPostWakeStampEvent) {
      this.activeOrderStampEvent = this.pendingPostWakeStampEvent;
      this.pendingPostWakeStampEvent = null;
    } else if (!this.activeOrderStampEvent && this.orderStampQueue.length > 0) {
      this.activeOrderStampEvent = this.orderStampQueue.shift() ?? null;
    }
    this.emitHud();
  }

  public dismissOrderStampCutscene(eventId?: number) {
    if (!this.activeOrderStampEvent) return;
    if (eventId !== undefined && this.activeOrderStampEvent.id !== eventId) return;
    this.processedOrderStampIds.add(this.activeOrderStampEvent.id);
    let nextEvent: OrderStampEvent | null = null;
    while (this.orderStampQueue.length > 0) {
      const candidate = this.orderStampQueue.shift()!;
      if (!this.processedOrderStampIds.has(candidate.id)) {
        nextEvent = candidate;
        break;
      }
    }
    this.activeOrderStampEvent = nextEvent;
    this.emitHud(true);
  }

  public playStampSfx(success: boolean) {
    this.audio.playStampImpact(success);
  }

  private triggerOrderStampCutscene(
    outcome: OrderStampOutcome,
    orders: DeliveryOrder[],
    reason: 'delivered' | 'expired' | 'sleep',
    deferUntilWakeEnds: boolean
  ) {
    if (orders.length === 0) return;
    this.orderStampSeq += 1;
    const evt: OrderStampEvent = {
      id: this.orderStampSeq,
      outcome,
      reason,
      orders: orders.map((o) => ({ ...o })),
    };
    if (deferUntilWakeEnds) {
      if (!this.pendingPostWakeStampEvent) {
        this.pendingPostWakeStampEvent = evt;
      } else {
        this.orderStampQueue.push(evt);
      }
      return;
    }
    if (this.activeOrderStampEvent || this.wakeCutscene.active) {
      this.orderStampQueue.push(evt);
      return;
    }
    this.activeOrderStampEvent = evt;
    this.emitHud(true);
  }

  private syncTownCrystalsVisual() {
    this.world.townCrystals.syncReputation(this.townReputation, this.settings.language);
  }

  public openTownCrystalsInspect() {
    if (
      this.mode !== 'playing' ||
      this.body.isMounted ||
      this.wakeCutscene.active ||
      this.mirrorFocusPhase !== 'idle' ||
      this.crystalFocusPhase === 'rising' ||
      this.crystalFocusPhase === 'inspecting'
    ) {
      return;
    }
    this.syncTownCrystalsVisual();
    if (this.crystalFocusPhase === 'idle') {
      this.crystalBaseCamPos.copy(this.camera.position);
      this.crystalBaseCamQuat.copy(this.camera.quaternion);
    }
    this.world.townCrystals.getWorldFocusPose(this.crystalTargetCamPos, this._crystalLookTarget);
    this._crystalLookMat.lookAt(
      this.crystalTargetCamPos,
      this._crystalLookTarget,
      this._camUp
    );
    this.crystalTargetCamQuat.setFromRotationMatrix(this._crystalLookMat);
    this.crystalFocusPhase = 'rising';
    this.tutorialProgress.flags.inspectedTownCrystals = true;
    this.keysHeld.clear();
    this.isDraggingLook = false;
    this.audio.playCrystalLevitate(true);
    this.emitHud(true);
  }

  public closeTownCrystalsInspect() {
    if (this.crystalFocusPhase === 'idle' || this.crystalFocusPhase === 'lowering') return;
    this.crystalFocusPhase = 'lowering';
    this.audio.playCrystalLevitate(false);
    this.emitHud(true);
  }

  public openMirrorInspect() {
    if (
      this.mode !== 'playing' ||
      this.body.isMounted ||
      this.wakeCutscene.active ||
      this.studyPickupAnimTimer > 0 ||
      this.jumpscareTimer > 0 ||
      this.isBeingDragged ||
      this.roadGiantState.phase !== 'idle' ||
      this.backpackPhase !== 'closed' ||
      this.activeStation !== 'none' ||
      this.orderBoardFocusPhase !== 'idle' ||
      this.crystalFocusPhase !== 'idle' ||
      this.mirrorFocusPhase === 'zooming_in' ||
      this.mirrorFocusPhase === 'inspecting' ||
      this.activeDialogue !== null ||
      this.activeOverlay !== 'none'
    ) {
      return;
    }
    if (this.polaroidViewfinderActive) {
      this.closePolaroidViewfinder(false, true);
    }
    if (this.bestiaryBookPhase !== 'closed') {
      this.resetBestiaryBookState();
    }
    if (this.recipeBookPhase !== 'closed') {
      this.resetRecipeBookState();
    }
    if (this.mirrorFocusPhase === 'idle') {
      this.mirrorBaseCamPos.copy(this.camera.position);
      this.mirrorBaseCamQuat.copy(this.camera.quaternion);
    }
    const baseY = groundHeightAt(CABIN_CENTER.x, CABIN_CENTER.z);
    this.world.cabinMirror.getInspectWorldPoses(
      baseY,
      this._mirrorAvatarPos,
      this.mirrorTargetCamPos,
      this._mirrorLookTarget
    );
    this._mirrorLookMat.lookAt(
      this.mirrorTargetCamPos,
      this._mirrorLookTarget,
      this._camUp
    );
    this.mirrorTargetCamQuat.setFromRotationMatrix(this._mirrorLookMat);
    this.mirrorSpinOffset = 0;
    this.mirrorCrouchPreview = Boolean(this.body.isCrouching);
    this.mirrorCrouchProgress = this.body.isCrouching ? 1 : 0;
    this.mirrorWalkDistance = this.body.walkDistance;
    this.mirrorWalkSpeed = 0;
    this.mirrorJumpY = 0;
    this.mirrorJumpVy = 0;
    this.mirrorJumpGrounded = true;
    this.protagonistJumpPrepTimer = 0;
    this.protagonistLandingImpact = 0;
    this.prevProtagonistYaw = CABIN_MIRROR_LOCAL.rotY;
    this.mirrorFocusPhase = 'zooming_in';
    this.activePrompt = null;
    this.keysHeld.clear();
    this.isDraggingLook = false;
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
    this.audio.playInteract();
    this.emitHud(true);
  }

  public closeMirrorInspect() {
    if (this.mirrorFocusPhase === 'idle' || this.mirrorFocusPhase === 'zooming_out') return;
    this.mirrorFocusPhase = 'zooming_out';
    this.keysHeld.clear();
    this.isDraggingLook = false;
    this.audio.playInteract();
    this.emitHud(true);
  }

  public rotateMirrorPreview(deltaRadians: number) {
    if (this.mirrorFocusPhase === 'idle') return;
    this.mirrorSpinOffset += deltaRadians;
  }

  public toggleMirrorCrouchPreview() {
    if (this.mirrorFocusPhase === 'idle') return;
    this.mirrorCrouchPreview = !this.mirrorCrouchPreview;
    this.audio.playInteract();
  }

  public triggerMirrorJumpPreview() {
    if (this.mirrorFocusPhase === 'idle' || !this.mirrorJumpGrounded) return;
    this.mirrorJumpVy = JUMP_VELOCITY;
    this.mirrorJumpGrounded = false;
    this.protagonistJumpPrepTimer = 0.11;
    this.protagonistLandingImpact = 0;
    this.protagonistJumpParity = this.protagonistJumpParity === 1 ? -1 : 1;
    this.audio.playJump();
  }

  private renderMirrorReflectionPass() {
    const mirror = this.world.cabinMirror;
    const uniforms = mirror.reflectionUniforms;
    uniforms.uFogColor.value.copy(this.fog.color);
    uniforms.uTime.value = this.elapsed;

    const isInspecting = this.mirrorFocusPhase !== 'idle';
    if (
      this.mode !== 'playing' ||
      this.wakeCutscene.active ||
      this.jumpscareTimer > 0 ||
      this.roadGiantState.phase !== 'idle'
    ) {
      uniforms.uHasReflection.value = 0.0;
      this.mirrorLastActive = false;
      return;
    }

    const quality = this.settings.graphicsQuality ?? 'high';
    if (!isInspecting) {
      if (
        quality === 'low' ||
        !this.world.cabinInteriorDetailGroup.visible ||
        !this.isCameraInsideCabin()
      ) {
        uniforms.uHasReflection.value = 0.0;
        this.mirrorLastActive = false;
        return;
      }
      mirror.mirrorPlaneObj.getWorldPosition(this._v1);
      const dx = this._v1.x - this.camera.position.x;
      const dy = this._v1.y - this.camera.position.y;
      const dz = this._v1.z - this.camera.position.z;
      const distSq = dx * dx + dy * dy + dz * dz;
      if (distSq > 6.6 * 6.6 || distSq < 0.0001) {
        uniforms.uHasReflection.value = 0.0;
        this.mirrorLastActive = false;
        return;
      }
      this._forward.set(0, 0, -1).applyQuaternion(this.camera.quaternion);
      const invDist = 1 / Math.sqrt(distSq);
      if (this._forward.x * dx * invDist + this._forward.z * dz * invDist < 0.08) {
        uniforms.uHasReflection.value = 0.0;
        this.mirrorLastActive = false;
        return;
      }
    }

    if (!updateMirrorReflectionCamera(this.mirrorWorkspace, mirror.mirrorPlaneObj, this.camera)) {
      uniforms.uHasReflection.value = 0.0;
      this.mirrorLastActive = false;
      return;
    }

    if (!isInspecting) {
      const moving =
        Math.abs(this.body.vx) + Math.abs(this.body.vz) + Math.abs(this.body.vy) > 0.08;
      const interval = quality === 'medium' ? (moving ? 3 : 6) : moving ? 1 : 3;
      this.mirrorFrameCounter = (this.mirrorFrameCounter + 1) % interval;
      if (this.mirrorLastActive && this.mirrorFrameCounter !== 0) {
        uniforms.uTextureMatrix.value.copy(this.mirrorWorkspace.textureMatrix);
        uniforms.uHasReflection.value = 1.0;
        return;
      }
    }
    this.mirrorLastActive = true;

    this.protagonist.setFirstPersonVisibility(false);
    this.protagonist.setFirstPersonViewOffsets(false);
    this.protagonist.syncEquipment(this.wearingRaincoat, this.wearingMushroomCoat);
    const mirrorHeldState = this.getActiveProtagonistHeldItemState(this.protagonistHeldItemState);
    this.protagonist.syncHeldItem(mirrorHeldState);
    const mirrorPourProgress =
      mirrorHeldState.kind === 'watering_can'
        ? mirrorHeldState.wateringPourProgress ?? 0
        : mirrorHeldState.kind === 'water_bucket'
        ? mirrorHeldState.bucketPourProgress ?? 0
        : 0;
    this.syncProtagonistGemGlow();
    const jumpAnticipation = this.protagonistJumpPrepTimer / 0.11;
    let targetYaw: number;
    if (isInspecting) {
      const baseY = groundHeightAt(CABIN_CENTER.x, CABIN_CENTER.z);
      mirror.getInspectWorldPoses(
        baseY,
        this._mirrorAvatarPos,
        this._v1,
        this._mirrorLookTarget
      );
      this.protagonist.group.position.set(
        this._mirrorAvatarPos.x,
        this._mirrorAvatarPos.y + this.mirrorJumpY,
        this._mirrorAvatarPos.z
      );
      targetYaw = CABIN_MIRROR_LOCAL.rotY + this.mirrorSpinOffset;
      const rawDelta = Math.atan2(
        Math.sin(targetYaw - this.prevProtagonistYaw),
        Math.cos(targetYaw - this.prevProtagonistYaw)
      );
      this.protagonist.group.rotation.set(0, targetYaw, 0);
      const wearingCoat = this.wearingRaincoat || this.wearingMushroomCoat;
      this.protagonist.updatePose({
        elapsed: this.elapsed,
        walkDistance: this.mirrorWalkDistance,
        horizontalSpeed: this.mirrorWalkSpeed,
        sprinting: false,
        crouching: this.mirrorCrouchPreview,
        crouchAmount: this.mirrorCrouchProgress,
        wearingCoat,
        turnDeltaYaw: rawDelta * 1.5,
        grounded: this.mirrorJumpGrounded,
        verticalVelocity: this.mirrorJumpVy,
        jumpAnticipation,
        landingImpact: this.protagonistLandingImpact,
        airborneLegParity: this.protagonistJumpParity,
        mounted: false,
        heldItem: mirrorHeldState.kind,
        pourProgress: mirrorPourProgress,
      });
    } else {
      const cabinFloorY =
        groundHeightAt(CABIN_CENTER.x, CABIN_CENTER.z) + CABIN_MIRROR_LOCAL.y;
      const avatarY = this.body.isMounted
        ? this.body.y + (PLAYER_MOUNT_EYE_HEIGHT - PROTAGONIST_EYE_HEIGHT)
        : Math.max(this.body.y, cabinFloorY);
      this.protagonist.group.position.set(this.body.x, avatarY, this.body.z);
      targetYaw = this.body.yaw;
      const rawDelta = Math.atan2(
        Math.sin(targetYaw - this.prevProtagonistYaw),
        Math.cos(targetYaw - this.prevProtagonistYaw)
      );
      const horizSpeed = Math.hypot(this.body.vx, this.body.vz);
      const isCrouch = Boolean(this.body.isCrouching && !this.body.isMounted);
      const isSprint = !isCrouch && horizSpeed > WALK_SPEED * 1.18;
      const wearingCoat = this.wearingRaincoat || this.wearingMushroomCoat;
      this.protagonist.group.rotation.set(0, targetYaw, 0);
      this.protagonist.updatePose({
        elapsed: this.elapsed,
        walkDistance: this.body.walkDistance,
        horizontalSpeed: horizSpeed,
        sprinting: isSprint,
        crouching: isCrouch,
        crouchAmount: this.body.isMounted ? 0 : this.crouchProgress,
        wearingCoat,
        turnDeltaYaw: rawDelta * 1.5,
        grounded: this.body.grounded || this.body.isMounted,
        verticalVelocity: this.body.isMounted ? 0 : this.body.vy,
        jumpAnticipation: this.body.isMounted ? 0 : jumpAnticipation,
        landingImpact: this.body.isMounted ? 0 : this.protagonistLandingImpact,
        airborneLegParity: this.protagonistJumpParity,
        mounted: this.body.isMounted,
        heldItem: mirrorHeldState.kind,
        pourProgress: mirrorPourProgress,
      });
    }
    this.prevProtagonistYaw = targetYaw;
    this.protagonist.group.updateMatrixWorld(true);

    // Subtle warm front fill exclusively during the mirror pass so the protagonist remains legible against the cozy cabin
    const lantern = this.playerLanternLight;
    const savedLx = lantern.position.x;
    const savedLy = lantern.position.y;
    const savedLz = lantern.position.z;
    const savedLr = lantern.color.r;
    const savedLg = lantern.color.g;
    const savedLb = lantern.color.b;
    const savedLInt = lantern.intensity;
    const savedLDist = lantern.distance;
    const minMirrorFill = isInspecting ? (this.cabinLampOn ? 2.15 : 1.35) : 1.15;
    if (savedLInt < minMirrorFill || isInspecting) {
      const baseY = groundHeightAt(CABIN_CENTER.x, CABIN_CENTER.z);
      const sinR = Math.sin(CABIN_MIRROR_LOCAL.rotY);
      const cosR = Math.cos(CABIN_MIRROR_LOCAL.rotY);
      lantern.position.set(
        CABIN_CENTER.x + CABIN_MIRROR_LOCAL.x + sinR * 0.72,
        baseY + 1.65,
        CABIN_CENTER.z + CABIN_MIRROR_LOCAL.z + cosR * 0.72
      );
      lantern.color.setHex(0xf2decb);
      lantern.intensity = Math.max(savedLInt, minMirrorFill);
      lantern.distance = Math.max(savedLDist, 6.8);
    }

    this.syncPs1LightUniforms(this.mirrorWorkspace.virtualCamera, true);

    lantern.position.set(savedLx, savedLy, savedLz);
    lantern.color.setRGB(savedLr, savedLg, savedLb);
    lantern.intensity = savedLInt;
    lantern.distance = savedLDist;

    const prevRainVisible = this.rainLines.visible;
    const prevBoltVisible = this.boltLines.visible;
    mirror.glassMesh.visible = false;
    this.protagonist.group.visible = true;
    this.rainLines.visible = false;
    this.boltLines.visible = false;

    this.renderer.setRenderTarget(this.mirrorRT);
    this.renderer.clear();
    this.renderer.render(this.scene, this.mirrorWorkspace.virtualCamera);

    mirror.glassMesh.visible = true;
    this.protagonist.group.visible = false;
    this.rainLines.visible = prevRainVisible;
    this.boltLines.visible = prevBoltVisible;

    uniforms.uTextureMatrix.value.copy(this.mirrorWorkspace.textureMatrix);
    uniforms.uHasReflection.value = 1.0;
  }

  private isReadingOpenBookNow(): boolean {
    return (
      (this.leftHandItem === 'bestiary' &&
        (this.bestiaryBookPhase !== 'closed' || this.bestiaryBookOpenProgress > 0.02)) ||
      (this.leftHandItem === 'recipe_book' &&
        (this.recipeBookPhase !== 'closed' || this.recipeBookOpenProgress > 0.02))
    );
  }

  private canToggleCameraPerspective(): boolean {
    return (
      this.mode === 'playing' &&
      !this.blackCutscene.active &&
      !this.wakeCutscene.active &&
      !this.amanitaStaging.active &&
      this.jumpscareTimer <= 0 &&
      this.roadGiantState.phase === 'idle' &&
      this.studyPickupAnimTimer <= 0 &&
      this.mirrorFocusPhase === 'idle' &&
      this.crystalFocusPhase === 'idle' &&
      this.orderBoardFocusPhase === 'idle' &&
      this.activeDialogue === null &&
      this.activeStation === 'none' &&
      this.activeOverlay === 'none' &&
      this.backpackPhase === 'closed' &&
      !this.polaroidViewfinderActive &&
      !this.isReadingOpenBookNow()
    );
  }

  private isThirdPersonCameraActive(): boolean {
    return (
      this.cameraMode === 'third_person' &&
      this.mode === 'playing' &&
      !this.blackCutscene.active &&
      !this.wakeCutscene.active &&
      !this.amanitaStaging.active &&
      this.jumpscareTimer <= 0 &&
      this.roadGiantState.phase === 'idle' &&
      this.studyPickupAnimTimer <= 0 &&
      this.mirrorFocusPhase === 'idle' &&
      this.crystalFocusPhase === 'idle' &&
      this.orderBoardFocusPhase === 'idle' &&
      this.backpackPhase === 'closed' &&
      !this.polaroidViewfinderActive &&
      !this.isReadingOpenBookNow()
    );
  }

  private shouldRenderProtagonistInMainPass(): boolean {
    if (
      this.mode !== 'playing' &&
      !(this.mode === 'paused' && this.cameraMode === 'third_person')
    ) {
      return false;
    }
    if (
      this.blackCutscene.active ||
      this.wakeCutscene.active ||
      this.amanitaStaging.active ||
      this.jumpscareTimer > 0 ||
      this.roadGiantState.phase !== 'idle' ||
      this.studyPickupAnimTimer > 0 ||
      this.mirrorFocusPhase !== 'idle' ||
      this.crystalFocusPhase !== 'idle' ||
      this.orderBoardFocusPhase !== 'idle' ||
      this.backpackPhase !== 'closed' ||
      this.polaroidViewfinderActive ||
      this.isReadingOpenBookNow()
    ) {
      return false;
    }
    const thirdPersonActive =
      this.isThirdPersonCameraActive() ||
      (this.mode === 'paused' && this.cameraMode === 'third_person');
    if (this.body.isMounted && !thirdPersonActive) {
      return false;
    }
    return true;
  }

  private getActiveProtagonistHeldItemState(
    out: ProtagonistHeldItemState
  ): ProtagonistHeldItemState {
    if (this.body.isMounted) {
      out.kind = 'none';
      out.potionId = null;
      out.ingredientId = null;
      out.waterBucketHasWater = false;
      out.wateringCanWater = 0;
      out.wateringPourProgress = 0;
      out.bucketPourProgress = 0;
      return out;
    }

    const wateringPourProgress =
      this.wateringAnimTimer > 0
        ? Math.min(1, Math.max(0, 1 - this.wateringAnimTimer / WATERING_ANIM_DURATION))
        : 0;
    const bucketPourProgress =
      this.bucketPourAnimTimer > 0
        ? Math.min(1, Math.max(0, 1 - this.bucketPourAnimTimer / 0.7))
        : 0;

    out.potionId = null;
    out.ingredientId = null;
    out.waterBucketHasWater = doesHeldBucketHaveWater(this.dragonflyCare);
    out.wateringCanWater = this.dragonflyCare.wateringCanWater;
    out.wateringPourProgress = wateringPourProgress;
    out.bucketPourProgress = bucketPourProgress;

    if (
      this.polaroidReloadTimer > 0 ||
      this.polaroidEquipPhase === 'raising' ||
      this.polaroidEquipPhase === 'lowering' ||
      this.polaroidDevelopTimer > 0
    ) {
      out.kind = 'polaroid_camera';
      return out;
    }

    const cameraFreeForBook =
      !this.polaroidViewfinderActive && this.polaroidEquipPhase === 'stored';
    if (cameraFreeForBook && this.leftHandItem === 'bestiary') {
      out.kind = 'bestiary';
      return out;
    }
    if (cameraFreeForBook && this.leftHandItem === 'recipe_book') {
      out.kind = 'recipe_book';
      return out;
    }
    if (this.isCarryingBox()) {
      out.kind = 'parcel_box';
      return out;
    }
    if (this.isHoldingPotion() && this.equippedPotionId) {
      out.kind = 'potion';
      out.potionId = this.equippedPotionId;
      return out;
    }
    if (this.isHoldingEmptyFlask()) {
      out.kind = 'empty_flask';
      return out;
    }
    if (this.isHoldingIngredient() && this.equippedIngredientId) {
      out.kind = 'ingredient';
      out.ingredientId = this.equippedIngredientId;
      return out;
    }
    if (this.isHoldingWateringCan()) {
      out.kind = 'watering_can';
      return out;
    }
    if (this.isHoldingPolaroidFilm()) {
      out.kind = 'polaroid_film';
      return out;
    }
    if (this.isHoldingWaterBucket()) {
      out.kind = 'water_bucket';
      return out;
    }
    out.kind = 'none';
    return out;
  }

  private syncProtagonistGemGlow() {
    const gemAtmo = computeAtmosphere(this.hourFloat);
    const gemNightFactor = Math.min(1, Math.max(0, gemAtmo.starAlpha));
    const gemFogFactor = Math.min(1, Math.max(0, (85 - this.fog.far) / 60));
    const gemInDenseMist =
      isInCrossroadsFog(this.body.x, this.body.z) ||
      isPointInThreeKeysMist(this.body.x, this.body.z) ||
      this.weatherState.rainIntensity > 0.45;
    this.protagonist.updateGemGlow({
      nightFactor: gemNightFactor,
      fogFactor: gemFogFactor,
      inDenseMist: gemInDenseMist,
      elapsed: this.elapsed,
    });
  }

  private syncProtagonistMainPose(thirdPersonActive: boolean, trackTurnDelta = true) {
    const isRidingFrog = this.body.isMounted && this.activeMountKind === 'giant_frog';
    const frogBobY = isRidingFrog ? this.world.giantFrog.bodyPivot.position.y - 0.72 : 0;
    const dragonflyHoverOffset =
      this.body.isMounted && !isRidingFrog
        ? this.world.dragonflyGroup.position.y - (this.body.y + 0.08)
        : 0;
    const avatarY = this.body.isMounted
      ? isRidingFrog
        ? this.body.y + GIANT_FROG_RIDER_SEAT_Y_OFFSET + frogBobY
        : this.body.y + 0.44 + dragonflyHoverOffset
      : this.body.y + this.cabinFloorCamLift;
    const seatFwdOffset = this.body.isMounted ? (isRidingFrog ? 0.05 : 0.12) : 0;
    const avatarX = this.body.x - Math.sin(this.body.yaw) * seatFwdOffset;
    const avatarZ = this.body.z - Math.cos(this.body.yaw) * seatFwdOffset;
    this.protagonist.group.position.set(avatarX, avatarY, avatarZ);
    this.protagonist.group.rotation.set(
      isRidingFrog ? -this.world.giantFrog.bodyPivot.rotation.x * 0.65 : 0,
      this.body.yaw,
      this.body.isMounted && !isRidingFrog ? this.dragonflyBankAngle * 0.65 : 0
    );
    this.protagonist.syncEquipment(this.wearingRaincoat, this.wearingMushroomCoat);
    const heldState = this.getActiveProtagonistHeldItemState(this.protagonistHeldItemState);
    this.protagonist.syncHeldItem(heldState);
    this.syncProtagonistGemGlow();

    const firstPersonOffsets = !thirdPersonActive;
    this.protagonist.setFirstPersonVisibility(firstPersonOffsets);
    this.protagonist.setFirstPersonViewOffsets(firstPersonOffsets, this.body.pitch);

    const rawDelta = trackTurnDelta
      ? Math.atan2(
          Math.sin(this.body.yaw - this.prevMainProtagonistYaw),
          Math.cos(this.body.yaw - this.prevMainProtagonistYaw)
        )
      : 0;
    this.prevMainProtagonistYaw = this.body.yaw;
    const horizSpeed = Math.hypot(this.body.vx, this.body.vz);
    const isCrouch = Boolean(this.body.isCrouching && !this.body.isMounted);
    const isSprint = !isCrouch && horizSpeed > WALK_SPEED * 1.18;
    const wearingCoat = this.wearingRaincoat || this.wearingMushroomCoat;
    const jumpAnticipation = this.protagonistJumpPrepTimer / 0.11;
    const pourProgress =
      heldState.kind === 'watering_can'
        ? heldState.wateringPourProgress ?? 0
        : heldState.kind === 'water_bucket'
        ? heldState.bucketPourProgress ?? 0
        : 0;
    this.protagonist.updatePose({
      elapsed: this.elapsed,
      walkDistance: this.body.walkDistance,
      horizontalSpeed: horizSpeed,
      sprinting: isSprint,
      crouching: isCrouch,
      crouchAmount: this.body.isMounted ? 0 : this.crouchProgress,
      wearingCoat,
      turnDeltaYaw: rawDelta * 1.5,
      grounded: this.body.grounded || this.body.isMounted,
      verticalVelocity: this.body.isMounted ? 0 : this.body.vy,
      jumpAnticipation: this.body.isMounted ? 0 : jumpAnticipation,
      landingImpact: this.body.isMounted ? 0 : this.protagonistLandingImpact,
      airborneLegParity: this.protagonistJumpParity,
      mounted: this.body.isMounted,
      mountKind: this.body.isMounted ? this.activeMountKind : 'none',
      heldItem: heldState.kind,
      pourProgress,
    });
    this.protagonist.group.updateMatrixWorld(true);
  }

  private prepareProtagonistForMainPass() {
    if (!this.shouldRenderProtagonistInMainPass()) {
      this.protagonist.group.visible = false;
      return;
    }
    const thirdPersonActive =
      this.isThirdPersonCameraActive() ||
      (this.mode === 'paused' && this.cameraMode === 'third_person');
    this.protagonist.group.visible = true;
    this.syncProtagonistMainPose(thirdPersonActive, false);
  }

  private handleWrongDeliveryAttempt(order: DeliveryOrder) {
    const now = this.elapsed;
    const last = this.wrongDeliveryCooldowns.get(order.id) ?? -Infinity;
    this.audio.playHurt();
    const townDisp = getTownName(order.townId, this.settings.language, order.townName);
    if (now - last >= 5.0) {
      this.wrongDeliveryCooldowns.set(order.id, now);
      const repRes = adjustTownReputation(
        this.townReputation,
        order.townId,
        REP_WRONG_DELIVERY
      );
      this.townReputation = repRes.next;
      this.syncTownCrystalsVisual();
      this.showToast(
        this.t(
          `Encomenda errada para ${townDisp}! Reputação caiu (${repRes.newPoints}/100). Confira o endereço no pedido [2].`,
          `Wrong parcel for ${townDisp}! Reputation dropped (${repRes.newPoints}/100). Check the address in your list [2].`
        )
      );
      this.notifyProgressChanged(false);
    } else {
      this.showToast(
        this.t(
          `Esta caixa não pertence a esta entrega! Troque a encomenda ou confira a lista [2].`,
          `This parcel does not belong to this delivery! Switch boxes or check your list [2].`
        )
      );
    }
    this.emitHud(true);
  }

  private checkUrgentOrderExpirations() {
    if (this.activeContractOrderIds.length === 0) return;
    const expiredOrders: DeliveryOrder[] = [];
    for (const id of this.activeContractOrderIds) {
      const ord = this.deliveries.find((d) => d.id === id && !d.delivered);
      if (ord && isUrgentOrderExpired(ord, this.hourFloat)) {
        expiredOrders.push({ ...ord });
      }
    }
    if (expiredOrders.length === 0) return;

    const expiredIds = new Set(expiredOrders.map((o) => o.id));
    let refundedPotions = 0;

    // Devolve poções de caixas carregadas/perdidas pertencentes aos pedidos expirados
    const keptParcels: CarriedParcel[] = [];
    for (const parcel of this.carriedParcels) {
      if (expiredIds.has(parcel.orderId)) {
        const qty = Math.max(1, parcel.potionCount ?? 1);
        this.craftedPotions[parcel.potionId] += qty;
        refundedPotions += qty;
      } else {
        keptParcels.push(parcel);
      }
    }
    this.carriedParcels = keptParcels.map((p, idx) =>
      idx === 0 ? { ...p, slot: 'hand' as const } : { ...p, slot: 'rack' as const }
    );
    if (this.droppedParcel && expiredIds.has(this.droppedParcel.orderId)) {
      const qty = Math.max(1, this.droppedParcel.potionCount ?? 1);
      this.craftedPotions[this.droppedParcel.potionId] += qty;
      refundedPotions += qty;
      this.droppedParcel = null;
      this.droppedBoxTownId = null;
      this.world.droppedParcelGroup.visible = false;
    }
    if (this.stolenParcel && expiredIds.has(this.stolenParcel.orderId)) {
      const qty = Math.max(1, this.stolenParcel.potionCount ?? 1);
      this.craftedPotions[this.stolenParcel.potionId] += qty;
      refundedPotions += qty;
      this.stolenParcel = null;
      this.thiefStolenTownId = null;
    }
    if (this.carriedParcels.length === 0 && this.leftHandItem === 'parcel_box') {
      this.leftHandItem = 'none';
    }

    this.activeContractOrderIds = this.activeContractOrderIds.filter((id) => !expiredIds.has(id));
    this.activeContractOrderId = this.activeContractOrderIds[0] ?? null;

    for (const expOrd of expiredOrders) {
      this.townReputation = adjustTownReputation(
        this.townReputation,
        expOrd.townId,
        REP_FAILED_ORDER
      ).next;
      const replenished = replenishDeliveredOrderSlot(
        this.deliveries,
        expOrd.id,
        this.nextOrderSequence,
        Math.random,
        this.day
      );
      this.deliveries = replenished.deliveries;
      this.nextOrderSequence = replenished.nextOrderSequence;
    }
    if (
      this.day === 2 &&
      !this.tutorialProgress.completedDays.includes(2) &&
      this.getDeliveredTodayCountForCurrentDay() === 0 &&
      !this.deliveries.some((d) => !d.delivered && d.tag === 'entrega urgente')
    ) {
      const forcedUrgent = generateRandomDeliveryOrder(
        this.nextOrderSequence,
        Math.random,
        'mushroom_skylight',
        { day: 2, complexityMode: 'simple', forcedTag: 'entrega urgente' }
      );
      this.nextOrderSequence += 1;
      this.deliveries =
        this.deliveries.length > 0
          ? [forcedUrgent, ...this.deliveries.slice(1)]
          : [forcedUrgent];
    }

    this.syncTownCrystalsVisual();
    this.syncDeliveryVisuals();
    syncTownVillagerOrders(this.world.townResidents, this.deliveries);
    this.syncActiveParcelVisual();
    this.syncOrderBoardVisual();
    this.syncBackpackContents();

    if (
      this.activeDialogue?.kind === 'recipient' &&
      expiredIds.has(this.activeDialogue.orderId)
    ) {
      this.activeDialogue = null;
    }

    this.triggerOrderStampCutscene('failed', expiredOrders, 'expired', false);
    this.showToast(
      refundedPotions > 0
        ? this.t(
            `Prazo urgente estourado! ${expiredOrders.length} pedido(s) expirado(s), reputação reduzida e ${refundedPotions} poção(ões) voltaram para a bolsa.`,
            `Urgent deadline missed! ${expiredOrders.length} order(s) expired, reputation dropped, and ${refundedPotions} potion(s) returned to your bag.`
          )
        : this.t(
            `Prazo urgente estourado! ${expiredOrders.length} pedido(s) expirado(s) e reputação da cidade reduzida.`,
            `Urgent deadline missed! ${expiredOrders.length} order(s) expired and town reputation dropped.`
          )
    );
    this.notifyProgressChanged(true);
    this.emitHud(true);
  }

  public skipWakeCutscene() {
    if (this.mode !== 'playing' || !this.wakeCutscene.active) return;
    this.finishWakeCutscene(true);
  }

  private stepWakeCutsceneFrame(dt: number) {
    const step = stepWakeCutscene(this.wakeCutscene, dt);
    if (step.finished) {
      this.finishWakeCutscene(false);
      return;
    }

    const pose = evaluateWakeCutscenePose(this.wakeCutscene.elapsed, this.getLocalWakeBunkSlot());
    // [Remoção do Som ao Iniciar Jogo] Mantém o despertar silencioso (sem sininho ao abrir os olhos)
    if (pose.blinkCountCompleted >= 1 && this.wakeCutscene.blinkCueCount === 0) {
      this.wakeCutscene.blinkCueCount = 1;
    }
    if (
      pose.phase === 'standing' &&
      pose.standProgress >= 0.45 &&
      !this.wakeCutscene.standFootstepPlayed
    ) {
      this.wakeCutscene.standFootstepPlayed = true;
      this.audio.playFootstep('wood', 0.85);
    }

    this.camera.position.set(pose.cameraPos.x, pose.cameraPos.y, pose.cameraPos.z);
    this.camera.rotation.set(
      pose.cameraEuler.pitch,
      pose.cameraEuler.yaw,
      pose.cameraEuler.roll,
      'YXZ'
    );
    this.camera.updateMatrixWorld();

    const atmo = computeAtmosphere(this.hourFloat);
    const cabinProfile = getLanternLightProfile(
      this.lanternMode,
      this.lanternOil,
      atmo.lanternWarmth,
      true,
      getLanternDrainMultiplier(this.upgrades),
      this.upgrades.lanternLevel,
      this.settings.language
    );
    this.playerLanternLight.position.set(WAKE_STAND_POS.x, 1.25, WAKE_STAND_POS.z);
    this.playerLanternLight.distance = cabinProfile.radius;
    this.playerLanternLight.intensity =
      cabinProfile.intensity * (0.94 + Math.sin(this.elapsed * 7.5) * 0.04) +
      pose.wakeLightBoost * 0.55;
    this.playerLanternLight.color.setHex(0xffa64d);

    this.camera.getWorldDirection(this._forward);
    this._v1.set(0, 1, 0).applyQuaternion(this.camera.quaternion).normalize();
    this.audio.updateListenerPose(
      this.camera.position.x,
      this.camera.position.y,
      this.camera.position.z,
      this._forward.x,
      this._forward.y,
      this._forward.z,
      this._v1.x,
      this._v1.y,
      this._v1.z
    );
    this.audio.updateAmbience(dt, 0, false, true, false);
    this.audio.stopNightSuspenseAudio();
    this.audio.silenceDragonflyFlightAudio();

    this.wakeCutsceneHud = {
      active: true,
      phase: pose.phase,
      eyelidOpen: pose.eyelidOpen,
      wakeLightBoost: pose.wakeLightBoost,
      fadeInAlpha: pose.fadeInAlpha,
      breathingOffset: pose.breathingOffset,
    };

    this.hudEmitTimer += dt;
    if (step.phaseChanged || this.hudEmitTimer >= 0.032) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
  }

  private hasSeenNarrative(id: NarrativeCutsceneId): boolean {
    return hasSeenNarrativeCutscene(this.narrativeCutscenesSeen, id);
  }

  private syncSkyTitleScale() {
    const dims = computeSkyTitleWorldDimensions(
      this.camera.fov,
      this.camera.aspect,
      SKY_TITLE_DISTANCE
    );
    this.skyTitleMesh.scale.set(dims.width, dims.height, 1);
  }

  private updateSkyTitleTexture() {
    const ctx = this.skyTitleCanvas.getContext('2d');
    if (!ctx) return;
    const cw = this.skyTitleCanvas.width;
    const ch = this.skyTitleCanvas.height;
    ctx.clearRect(0, 0, cw, ch);
    const title = getSkyTitleText(this.settings.language).toUpperCase();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const layout = fitSkyTitleCanvasLines(
      title,
      (candidate, fontSizePx) => {
        ctx.font = `bold ${fontSizePx}px "Silkscreen", "VT323", "Courier New", monospace`;
        return ctx.measureText(candidate).width;
      },
      cw,
      ch
    );
    ctx.font = `bold ${layout.fontSizePx}px "Silkscreen", "VT323", "Courier New", monospace`;
    const centerX = cw * 0.5;
    const totalHeight = (layout.lines.length - 1) * layout.lineHeightPx;
    const startY = ch * 0.5 - totalHeight * 0.5;
    const shadowOffset = Math.max(3, Math.round(layout.fontSizePx * 0.065));
    for (let i = 0; i < layout.lines.length; i++) {
      const y = startY + i * layout.lineHeightPx;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.78)';
      ctx.fillText(layout.lines[i], centerX + shadowOffset, y + shadowOffset, layout.safeMaxTextWidth);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(layout.lines[i], centerX, y, layout.safeMaxTextWidth);
    }
    this.skyTitleTex.needsUpdate = true;
    this.syncSkyTitleScale();
  }

  private resetTransientNarrativeCutscenes() {
    this.blackCutscene = createInitialBlackCutsceneState();
    this.skyTitleState = createInitialSkyTitleState();
    this.amanitaStaging = createInitialAmanitaStagingState();
    this.pendingBestiary10Cutscene = false;
    this.bestiary10DelayTimer = 0;
    this.skyTitleMesh.visible = false;
    this.skyTitleMat.opacity = 0;
    this.audio.stopNarrativeTypewriterAudio();
    this.audio.setCutsceneAmbienceDucked(false);
  }

  private triggerNarrativeCutscene(
    id: Exclude<NarrativeCutsceneId, 'title_sky'>,
    options?: { allowAlreadyMarked?: boolean }
  ): boolean {
    if (!options?.allowAlreadyMarked && this.hasSeenNarrative(id)) {
      return false;
    }
    if (this.blackCutscene.active) {
      return false;
    }
    this.narrativeCutscenesSeen = markNarrativeCutsceneSeen(this.narrativeCutscenesSeen, id);
    this.blackCutscene = startBlackCutscene(id, this.settings.language);
    this.keysHeld.clear();
    this.jumpJustPressed = false;
    this.interactJustPressed = false;
    this.struggleJustPressed = false;
    this.useOilFlaskJustPressed = false;
    this.useSoundFlaskJustPressed = false;
    this.useSweetJustPressed = false;
    this.useSprintTonicJustPressed = false;
    this.useHotTeaJustPressed = false;
    this.useWarmElixirJustPressed = false;
    this.pendingYawDelta = 0;
    this.pendingPitchDelta = 0;
    this.resetTouchInputs();
    this.isDraggingLook = false;
    this.activePrompt = null;
    this.body.vx = 0;
    this.body.vz = 0;
    if (this.body.isMounted) {
      this.body.vy = 0;
    }
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
    this.audio.unlock();
    this.audio.silenceDragonflyFlightAudio();
    this.audio.stopNightSuspenseAudio();
    this.audio.stopNarrativeTypewriterAudio();
    this.audio.setCutsceneAmbienceDucked(true);
    this.notifyProgressChanged(false);
    this.emitHud(true);
    return true;
  }

  public playNarrativeLetterSound(char: string, charIndex: number) {
    if (!this.blackCutscene.active || this.blackCutscene.phase !== 'revealing') return;
    if (!isSpeakableCutsceneToken(char)) return;
    const cue = buildCutsceneTextSoundCue(charIndex, char);
    this.audio.playNarrativeTypewriterTick({
      pitchMultiplier: cue.pitchMultiplier,
      gainMultiplier: cue.gainMultiplier,
    });
  }

  public stopNarrativeTypewriterAudio() {
    this.audio.stopNarrativeTypewriterAudio();
  }

  public advanceNarrativeCutscene() {
    if (!this.blackCutscene.active) return;
    this.audio.unlock();
    const prevPhase = this.blackCutscene.phase;
    this.blackCutscene = advanceBlackCutsceneInput(this.blackCutscene);
    if (
      this.blackCutscene.phase !== prevPhase ||
      this.blackCutscene.phase === 'waiting' ||
      this.blackCutscene.phase === 'slide_gap' ||
      this.blackCutscene.phase === 'fade_out' ||
      !this.blackCutscene.active
    ) {
      this.audio.stopNarrativeTypewriterAudio();
    }
    this.emitHud(true);
  }

  private stepGameplay(dt: number) {
    if (this.blackCutscene.active) {
      this.keysHeld.clear();
      this.jumpJustPressed = false;
      this.interactJustPressed = false;
      this.struggleJustPressed = false;
      this.pendingYawDelta = 0;
      this.pendingPitchDelta = 0;
      this.activePrompt = null;
      this.body.vx = 0;
      this.body.vz = 0;
      if (this.body.isMounted) {
        this.body.vy = 0;
      }
      this.audio.silenceDragonflyFlightAudio();
      this.audio.stopNightSuspenseAudio();
      this.audio.setCutsceneAmbienceDucked(true);

      const prevPhase = this.blackCutscene.phase;
      const step = stepBlackCutscene(this.blackCutscene, dt);
      this.blackCutscene = step.next;
      if (
        step.finished ||
        ((step.next.phase === 'waiting' ||
          step.next.phase === 'slide_gap' ||
          step.next.phase === 'fade_out') &&
          prevPhase !== step.next.phase)
      ) {
        this.audio.stopNarrativeTypewriterAudio();
      }
      if (step.finished) {
        this.keysHeld.clear();
        this.audio.setCutsceneAmbienceDucked(false);
        this.hudEmitTimer = 0;
        this.emitHud(true);
        return;
      }
      if (this.blackCutscene.phase === 'revealing' || prevPhase !== this.blackCutscene.phase) {
        this.hudEmitTimer = 0;
        this.emitHud();
      } else {
        this.hudEmitTimer += dt;
        if (this.hudEmitTimer >= 0.02) {
          this.hudEmitTimer = 0;
          this.emitHud();
        }
      }
      return;
    }
    if (this.wakeCutscene.active) {
      this.stepWakeCutsceneFrame(dt);
      return;
    }
    if (this.jumpscareTimer > 0) {
      this.audio.silenceDragonflyFlightAudio();
      this.keysHeld.clear();
      this.jumpJustPressed = false;
      this.interactJustPressed = false;
      this.struggleJustPressed = false;
      this.pendingYawDelta = 0;
      this.pendingPitchDelta = 0;
      this.activePrompt = null;
      this.body.vx = 0;
      this.body.vz = 0;

      this.jumpscareTimer = Math.max(0, this.jumpscareTimer - dt);
      const jitterYaw = (Math.random() - 0.5) * 0.085;
      const jitterPitch = (Math.random() - 0.5) * 0.085;
      this.camera.position.set(
        this.body.x,
        this.body.y +
          (this.body.isMounted
            ? PLAYER_MOUNT_EYE_HEIGHT
            : this.cabinFloorCamLift + PLAYER_EYE_HEIGHT),
        this.body.z
      );
      this.camera.rotation.set(
        this.body.pitch + jitterPitch,
        this.body.yaw + jitterYaw,
        (Math.random() - 0.5) * 0.06,
        'YXZ'
      );
      this.camera.updateMatrixWorld();

      if (this.jumpscareTimer <= 0) {
        this.audio.stopJumpscareScreamCry();
        if (this.jumpscarePendingDeath || this.health <= 0) {
          this.handlePlayerDeath();
          return;
        }
        this.emitHud();
        return;
      }

      this.hudEmitTimer += dt;
      if (this.hudEmitTimer >= 0.032) {
        this.hudEmitTimer = 0;
        this.emitHud();
      }
      return;
    }
    if (this.world.cabinInteriorDetailGroup.visible || this.crystalFocusPhase !== 'idle') {
      this.world.townCrystals.updateAnimation(dt, this.elapsed, this.crystalFocusProgress);
    }
    if (this.mirrorFocusPhase !== 'idle') {
      this.audio.silenceDragonflyFlightAudio();
      this.body.vx = 0;
      this.body.vz = 0;
      this.jumpJustPressed = false;
      this.interactJustPressed = false;
      this.pendingYawDelta = 0;
      this.pendingPitchDelta = 0;
      this.activePrompt = null;

      if (this.mirrorFocusPhase === 'zooming_in' || this.mirrorFocusPhase === 'inspecting') {
        const spinLeft = this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft');
        const spinRight = this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight');
        const spinDir = (spinRight ? 1 : 0) - (spinLeft ? 1 : 0);
        if (spinDir !== 0) {
          this.mirrorSpinOffset += spinDir * 2.35 * dt;
        }
        const walkFwd = this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp');
        const walkBack = this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown');
        const walkDir = (walkFwd ? 1 : 0) - (walkBack ? 1 : 0);
        if (walkDir !== 0 && this.mirrorJumpGrounded) {
          const previewSpeed = this.mirrorCrouchPreview
            ? WALK_SPEED * CROUCH_WALK_SPEED_MULT
            : WALK_SPEED;
          this.mirrorWalkSpeed = previewSpeed;
          this.mirrorWalkDistance += previewSpeed * dt * walkDir;
        } else {
          this.mirrorWalkSpeed = 0;
        }
      } else {
        this.mirrorWalkSpeed = 0;
      }
      if (!this.mirrorJumpGrounded) {
        this.mirrorJumpVy -= GRAVITY * dt;
        this.mirrorJumpY += this.mirrorJumpVy * dt;
        if (this.mirrorJumpY <= 0) {
          this.mirrorJumpY = 0;
          this.mirrorJumpVy = 0;
          this.mirrorJumpGrounded = true;
          this.protagonistLandingImpact = 0.92;
          this.audio.playFootstep('wood', 1.15);
        }
      }
      this.protagonistJumpPrepTimer = Math.max(0, this.protagonistJumpPrepTimer - dt);
      this.protagonistLandingImpact *= Math.exp(-9.5 * dt);
      if (this.protagonistLandingImpact < 0.004) {
        this.protagonistLandingImpact = 0;
      }
      const targetMirrorCrouch = this.mirrorCrouchPreview ? 1 : 0;
      this.mirrorCrouchProgress +=
        (targetMirrorCrouch - this.mirrorCrouchProgress) * (1 - Math.exp(-12 * dt));

      if (this.mirrorFocusPhase === 'zooming_in') {
        this.mirrorFocusProgress = Math.min(1, this.mirrorFocusProgress + dt / 0.34);
        if (this.mirrorFocusProgress >= 1) {
          this.mirrorFocusPhase = 'inspecting';
          if (!this.hasSeenNarrative('mirror_1')) {
            this.triggerNarrativeCutscene('mirror_1');
          } else if (this.day > 4 && !this.hasSeenNarrative('mirror_2')) {
            this.triggerNarrativeCutscene('mirror_2');
          }
          this.emitHud(true);
        }
      } else if (this.mirrorFocusPhase === 'zooming_out') {
        this.mirrorFocusProgress = Math.max(0, this.mirrorFocusProgress - dt / 0.28);
        if (this.mirrorFocusProgress <= 0) {
          this.mirrorFocusPhase = 'idle';
          this.camera.position.copy(this.mirrorBaseCamPos);
          this.camera.quaternion.copy(this.mirrorBaseCamQuat);
          if (Math.abs(this.camera.fov - 70) > 0.01) {
            this.camera.fov = 70;
            this.camera.updateProjectionMatrix();
          }
          this.camera.updateMatrixWorld();
          this.emitHud(true);
          return;
        }
      }

      const focusT = THREE.MathUtils.smoothstep(this.mirrorFocusProgress, 0, 1);
      this.camera.position.lerpVectors(this.mirrorBaseCamPos, this.mirrorTargetCamPos, focusT);
      this.camera.quaternion.slerpQuaternions(
        this.mirrorBaseCamQuat,
        this.mirrorTargetCamQuat,
        focusT
      );
      const targetFov = THREE.MathUtils.lerp(70, MIRROR_INSPECT_FOV, focusT);
      if (Math.abs(targetFov - this.camera.fov) > 0.01) {
        this.camera.fov = targetFov;
        this.camera.updateProjectionMatrix();
      }
      this.camera.updateMatrixWorld();
      return;
    }
    if (this.crystalFocusPhase !== 'idle') {
      this.audio.silenceDragonflyFlightAudio();
      this.body.vx = 0;
      this.body.vz = 0;
      this.jumpJustPressed = false;
      this.interactJustPressed = false;
      this.pendingYawDelta = 0;
      this.pendingPitchDelta = 0;
      this.activePrompt = null;

      if (this.crystalFocusPhase === 'rising') {
        this.crystalFocusProgress = Math.min(1, this.crystalFocusProgress + dt / 0.65);
        if (this.crystalFocusProgress >= 1) {
          this.crystalFocusPhase = 'inspecting';
        }
      } else if (this.crystalFocusPhase === 'lowering') {
        this.crystalFocusProgress = Math.max(0, this.crystalFocusProgress - dt / 0.48);
        if (this.crystalFocusProgress <= 0) {
          this.crystalFocusPhase = 'idle';
          this.crystalScreenBounds = [];
          this.camera.position.copy(this.crystalBaseCamPos);
          this.camera.quaternion.copy(this.crystalBaseCamQuat);
          this.camera.updateMatrixWorld();
          this.emitHud(true);
          return;
        }
      }

      const focusT = THREE.MathUtils.smoothstep(this.crystalFocusProgress, 0, 1);
      this.camera.position.lerpVectors(
        this.crystalBaseCamPos,
        this.crystalTargetCamPos,
        focusT
      );
      this.camera.quaternion.slerpQuaternions(
        this.crystalBaseCamQuat,
        this.crystalTargetCamQuat,
        focusT
      );
      this.camera.updateMatrixWorld();
      this.world.townCrystals.updateAnimation(dt, this.elapsed, this.crystalFocusProgress);
      this.crystalScreenBounds = this.world.townCrystals.getProjectedScreenBounds(
        this.camera,
        this.crystalFocusProgress
      );
      this.hudEmitTimer += dt;
      if (this.hudEmitTimer >= 0.032) {
        this.hudEmitTimer = 0;
        this.emitHud(true);
      }
      return;
    }
    if (this.activeStation === 'order_board' || this.orderBoardFocusPhase !== 'idle') {
      this.audio.silenceDragonflyFlightAudio();
      this.body.vx = 0;
      this.body.vz = 0;
      this.jumpJustPressed = false;
      this.interactJustPressed = false;
      this.pendingYawDelta = 0;
      this.pendingPitchDelta = 0;
      this.activePrompt = null;

      if (this.orderBoardFocusPhase === 'zooming_in') {
        this.orderBoardZoomProgress = Math.min(1, this.orderBoardZoomProgress + dt / 0.28);
        if (this.orderBoardZoomProgress >= 1) {
          this.orderBoardFocusPhase = 'reading';
        }
      } else if (this.orderBoardFocusPhase === 'zooming_out') {
        this.orderBoardZoomProgress = Math.max(0, this.orderBoardZoomProgress - dt / 0.28);
        if (this.orderBoardZoomProgress <= 0) {
          this.orderBoardFocusPhase = 'idle';
          this.activeOrderBoardOrderId = null;
          this.activeOrderBoardSlotIndex = null;
          this.camera.position.copy(this.orderBoardBaseCamPos);
          this.camera.quaternion.copy(this.orderBoardBaseCamQuat);
          this.camera.updateMatrixWorld();
          this.emitHud();
          return;
        }
      }

      const zoomT = THREE.MathUtils.smoothstep(this.orderBoardZoomProgress, 0, 1);
      this.camera.position.lerpVectors(
        this.orderBoardBaseCamPos,
        this.orderBoardTargetCamPos,
        zoomT
      );
      this.camera.quaternion.slerpQuaternions(
        this.orderBoardBaseCamQuat,
        this.orderBoardTargetCamQuat,
        zoomT
      );
      this.camera.updateMatrixWorld();

      const sinCamY = Math.sin(this.body.yaw);
      const cosCamY = Math.cos(this.body.yaw);
      const atmoBoard = computeAtmosphere(this.hourFloat);
      const lightProfileBoard = getLanternLightProfile(
        this.lanternMode,
        this.lanternOil,
        atmoBoard.lanternWarmth,
        true,
        getLanternDrainMultiplier(this.upgrades),
        this.upgrades.lanternLevel,
        this.settings.language
      );
      const flickerBoard = 0.92 + Math.sin(this.elapsed * 14) * 0.08;
      this.playerLanternLight.position.set(
        this.camera.position.x - sinCamY * 0.35 + cosCamY * 0.22,
        Math.max(this.body.y + 0.42, this.camera.position.y - 0.55),
        this.camera.position.z - cosCamY * 0.35 - sinCamY * 0.22
      );
      this.playerLanternLight.distance = lightProfileBoard.radius;
      this.playerLanternLight.intensity = lightProfileBoard.intensity * flickerBoard;
      this.playerLanternLight.color.setHex(
        lightProfileBoard.effectiveState === 'ember' ? 0xff5a22 : 0xff9a3d
      );
      this.viewmodel.uniforms.uLanternColor.value.copy(this.playerLanternLight.color);
      this.viewmodel.uniforms.uLanternIntensity.value =
        lightProfileBoard.effectiveState === 'off'
          ? 0.08
          : Math.min(2.2, lightProfileBoard.intensity * 0.45) * flickerBoard;
      this.viewmodel.update(
        this.elapsed,
        this.body.walkDistance,
        0,
        false,
        this.settings.headBobEnabled,
        false,
        null,
        false,
        null,
        false,
        0,
        this.settings.ps1JitterEnabled,
        this.wearingRaincoat,
        0,
        0,
        'none',
        0,
        0,
        1,
        0,
        0,
        0,
        false,
        0,
        false,
        false,
        4,
        0,
        this.wearingMushroomCoat,
        this.coatEquipAnimTimer > 0 ? 1 - this.coatEquipAnimTimer / COAT_EQUIP_ANIM_DURATION : 0
      );
      if (this.toastTimer > 0) {
        this.toastTimer -= dt;
        if (this.toastTimer <= 0) {
          this.toastMessage = null;
          this.emitHud();
        }
      }
      return;
    }

    if (
      this.activeStation !== 'none' ||
      this.activeDialogue !== null ||
      this.activeOverlay !== 'none'
    ) {
      // Freeze player movement while reading 2D overlays, Mural, or Town/Shop dialogue
      this.audio.silenceDragonflyFlightAudio();
      if (this.activeOverlay === 'map') {
        this.hudEmitTimer += dt;
        if (this.hudEmitTimer >= 0.2) {
          this.hudEmitTimer = 0;
          this.emitHud();
        }
      }
      return;
    }

    if (this.backpackPhase !== 'closed') {
      this.audio.silenceDragonflyFlightAudio();
      this.body.vx = 0;
      this.body.vz = 0;
      this.jumpJustPressed = false;
      this.interactJustPressed = false;
      this.pendingYawDelta = 0;
      this.pendingPitchDelta = 0;
      this.activePrompt = null;

      if (this.backpackPhase === 'opening') {
        this.backpackAnimProgress = Math.min(
          1,
          this.backpackAnimProgress + dt / BACKPACK_OPEN_DURATION
        );
        if (this.backpackAnimProgress >= 1) {
          this.backpackPhase = 'open';
          this.updateBackpackHover();
          this.emitHud();
        }
      } else if (this.backpackPhase === 'closing') {
        this.backpackAnimProgress = Math.max(
          0,
          this.backpackAnimProgress - dt / BACKPACK_CLOSE_DURATION
        );
        if (this.backpackAnimProgress <= 0) {
          this.backpackPhase = 'closed';
          this.backpackRig.root.visible = false;
          this.body.pitch = this.backpackBasePitch;
          this.renderer.domElement.style.cursor = '';
          this.emitHud();
        }
      }

      const p = this.backpackAnimProgress;
      const crouchT = THREE.MathUtils.smoothstep(p, 0, 0.85);
      const aspect = Math.max(0.45, this.camera.aspect || 1.77);
      const narrowFactor = aspect < 1.05 ? THREE.MathUtils.clamp(1.05 / aspect, 1.0, 1.52) : 1.0;
      const targetCrouchEyeY = Math.max(
        this.body.y + 1.06 + (narrowFactor - 1) * 0.34,
        this.backpackRestPos.y + 0.92 + (narrowFactor - 1) * 0.34
      );
      const cameraY = THREE.MathUtils.lerp(
        this.body.y + this.cabinFloorCamLift + PLAYER_EYE_HEIGHT,
        targetCrouchEyeY,
        crouchT
      );
      const stepBack = crouchT * (narrowFactor - 1) * 0.32;
      const leanFwd = crouchT * 0.04 - stepBack;
      const horizDist = Math.max(
        0.42,
        Math.hypot(this.backpackRestPos.x - this.body.x, this.backpackRestPos.z - this.body.z) - leanFwd
      );
      const targetPitch = THREE.MathUtils.clamp(
        Math.atan2(this.backpackRestPos.y + 0.16 - targetCrouchEyeY, horizDist) + 0.03,
        -0.96,
        -0.24
      );
      const curPitch = THREE.MathUtils.lerp(this.backpackBasePitch, targetPitch, crouchT);
      const sinY = Math.sin(this.body.yaw);
      const cosY = Math.cos(this.body.yaw);

      this.camera.position.set(
        this.body.x - sinY * leanFwd,
        cameraY,
        this.body.z - cosY * leanFwd
      );
      this.camera.rotation.set(curPitch, this.body.yaw, 0, 'YXZ');
      this.camera.updateMatrixWorld();

      this.backpackRig.setPose(
        this.backpackRestPos,
        this.backpackYaw,
        p,
        this.backpackHoveredEntry?.key ?? null,
        this.elapsed
      );

      if (this.backpackPhase === 'open' && this.backpackSelectionMode === 'pointer') {
        this.updateBackpackHover();
      }

      const inCabinBag =
        Math.hypot(this.body.x - CABIN_CENTER.x, this.body.z - CABIN_CENTER.z) < 4.5;
      const atmoBag = computeAtmosphere(this.hourFloat);
      const lightProfileBag = getLanternLightProfile(
        this.lanternMode,
        this.lanternOil,
        atmoBag.lanternWarmth,
        inCabinBag,
        getLanternDrainMultiplier(this.upgrades),
        this.upgrades.lanternLevel,
        this.settings.language
      );
      const flickerBag = 0.92 + Math.sin(this.elapsed * 14) * 0.08;
      this.playerLanternLight.position.set(
        this.camera.position.x - sinY * 0.35 + cosY * 0.22,
        Math.max(this.body.y + 0.42, this.camera.position.y - 0.55),
        this.camera.position.z - cosY * 0.35 - sinY * 0.22
      );
      this.playerLanternLight.distance = lightProfileBag.radius;
      this.playerLanternLight.intensity = lightProfileBag.intensity * flickerBag;
      this.playerLanternLight.color.setHex(
        lightProfileBag.effectiveState === 'ember' ? 0xff5a22 : 0xff9a3d
      );

      this.viewmodel.uniforms.uLanternColor.value.copy(this.playerLanternLight.color);
      this.viewmodel.uniforms.uLanternIntensity.value =
        lightProfileBag.effectiveState === 'off'
          ? 0.08
          : Math.min(2.2, lightProfileBag.intensity * 0.45) * flickerBag;
      const bagSneezeProgress =
        this.sneezeAnimTimer > 0
          ? Math.min(1, Math.max(0, 1 - this.sneezeAnimTimer / SNEEZE_ANIM_DURATION))
          : 0;
      this.viewmodel.update(
        this.elapsed,
        this.body.walkDistance,
        0,
        false,
        this.settings.headBobEnabled,
        this.isCarryingBox(),
        this.isHoldingPotion() ? this.equippedPotionId : null,
        this.isHoldingEmptyFlask(),
        this.isHoldingIngredient() ? this.equippedIngredientId : null,
        this.isHoldingWateringCan(),
        0,
        this.settings.ps1JitterEnabled,
        this.wearingRaincoat,
        0,
        bagSneezeProgress,
        'none',
        0,
        0,
        1,
        0,
        0,
        0,
        false,
        0,
        false,
        false,
        4,
        0,
        this.wearingMushroomCoat,
        this.coatEquipAnimTimer > 0 ? 1 - this.coatEquipAnimTimer / COAT_EQUIP_ANIM_DURATION : 0
      );

      this.hudEmitTimer += dt;
      if (this.hudEmitTimer >= 0.08) {
        this.hudEmitTimer = 0;
        this.emitHud();
      }
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      this.audio.silenceDragonflyFlightAudio();
      return;
    }

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toastMessage = null;
      }
    }

    if (this.polaroidFlashAlpha > 0) {
      this.polaroidFlashAlpha = Math.max(0, this.polaroidFlashAlpha - dt * 3.8);
    }
    if (this.polaroidReloadTimer > 0) {
      this.polaroidReloadTimer = Math.max(0, this.polaroidReloadTimer - dt);
    }
    if (this.polaroidDevelopTimer > 0) {
      this.polaroidDevelopTimer = Math.max(0, this.polaroidDevelopTimer - dt);
      if (this.polaroidDevelopTimer <= 0 && this.pendingGalleryPinSync) {
        this.syncPhotoGalleryBoard();
      }
    }
    const wasPickingUpStudyKit = this.studyPickupAnimTimer > 0;
    if (this.studyPickupAnimTimer > 0) {
      this.studyPickupAnimTimer = Math.max(0, this.studyPickupAnimTimer - dt);
    }
    const pickingUpStudyKit = this.studyPickupAnimTimer > 0;
    // Atualiza trajetória de subir/descer a Polaroid entre o pescoço e o visor nos olhos
    if (this.polaroidEquipPhase === 'raising') {
      this.polaroidRaiseProgress = Math.min(
        1,
        this.polaroidRaiseProgress + dt / POLAROID_RAISE_DURATION
      );
      const targetFov = getCameraFovForZoom(this.polaroidZoom);
      const fovT = Math.max(0, (this.polaroidRaiseProgress - 0.35) / 0.65);
      const fovSmooth = fovT * fovT * (3 - 2 * fovT);
      const nextFov = THREE.MathUtils.lerp(70, targetFov, fovSmooth);
      if (Math.abs(nextFov - this.camera.fov) > 0.01) {
        this.camera.fov = nextFov;
        this.camera.updateProjectionMatrix();
      }
      if (this.polaroidRaiseProgress >= 1) {
        this.polaroidEquipPhase = 'ready';
        this.polaroidViewfinderActive = true;
        this.camera.fov = targetFov;
        this.camera.updateProjectionMatrix();
        this.emitHud();
      }
    } else if (this.polaroidEquipPhase === 'lowering') {
      this.polaroidRaiseProgress = Math.max(
        0,
        this.polaroidRaiseProgress - dt / POLAROID_LOWER_DURATION
      );
      const targetFov = getCameraFovForZoom(this.polaroidZoom);
      const fovT = Math.max(0, (this.polaroidRaiseProgress - 0.25) / 0.75);
      const fovSmooth = fovT * fovT * (3 - 2 * fovT);
      const nextFov = THREE.MathUtils.lerp(70, targetFov, fovSmooth);
      if (Math.abs(nextFov - this.camera.fov) > 0.01) {
        this.camera.fov = nextFov;
        this.camera.updateProjectionMatrix();
      }
      if (this.polaroidRaiseProgress <= 0) {
        this.polaroidEquipPhase = 'stored';
        this.camera.fov = 70;
        this.camera.updateProjectionMatrix();
        this.emitHud();
      }
    }
    if (this.bestiaryAlertTimer > 0) {
      this.bestiaryAlertTimer = Math.max(0, this.bestiaryAlertTimer - dt);
      if (this.bestiaryAlertTimer <= 0) {
        this.bestiaryAlertText = null;
      }
    }
    if (this.animalStealthHintTimer > 0) {
      this.animalStealthHintTimer = Math.max(0, this.animalStealthHintTimer - dt);
      if (this.animalStealthHintTimer <= 0) {
        this.animalStealthHintText = null;
        this.emitHud();
      }
    }
    if (this.polaroidFilmHintTimer > 0) {
      this.polaroidFilmHintTimer = Math.max(0, this.polaroidFilmHintTimer - dt);
      if (this.polaroidFilmHintTimer <= 0) {
        this.polaroidFilmHintText = null;
        this.emitHud();
      }
    }

    if (this.leftHandItem === 'bestiary' && !this.polaroidViewfinderActive) {
      if (this.bestiaryBookPhase === 'opening') {
        this.bestiaryBookOpenProgress = Math.min(
          1,
          this.bestiaryBookOpenProgress + dt / BESTIARY_COVER_OPEN_DURATION
        );
        if (this.bestiaryBookOpenProgress >= 1) {
          this.bestiaryBookPhase = 'open';
          this.emitHud();
        }
      } else if (this.bestiaryBookPhase === 'closing') {
        this.bestiaryBookOpenProgress = Math.max(
          0,
          this.bestiaryBookOpenProgress - dt / BESTIARY_COVER_CLOSE_DURATION
        );
        if (this.bestiaryBookOpenProgress <= 0) {
          this.bestiaryBookPhase = 'closed';
          if (this.bestiaryPendingCloseUnequip) {
            this.bestiaryPendingCloseUnequip = false;
            this.leftHandItem = 'none';
          }
          this.emitHud();
        }
      }
      if (this.bestiaryFlipProgress > 0) {
        this.bestiaryFlipProgress = Math.min(
          1,
          this.bestiaryFlipProgress + dt / BESTIARY_PAGE_FLIP_DURATION
        );
        if (this.bestiaryFlipProgress >= 1) {
          this.bestiaryFlipProgress = 0;
          this.emitHud();
        }
      }
    }

    if (this.leftHandItem === 'recipe_book' && !this.polaroidViewfinderActive) {
      if (this.recipeBookPhase === 'opening') {
        this.recipeBookOpenProgress = Math.min(
          1,
          this.recipeBookOpenProgress + dt / BESTIARY_COVER_OPEN_DURATION
        );
        if (this.recipeBookOpenProgress >= 1) {
          this.recipeBookPhase = 'open';
          this.emitHud();
        }
      } else if (this.recipeBookPhase === 'closing') {
        this.recipeBookOpenProgress = Math.max(
          0,
          this.recipeBookOpenProgress - dt / BESTIARY_COVER_CLOSE_DURATION
        );
        if (this.recipeBookOpenProgress <= 0) {
          this.recipeBookPhase = 'closed';
          if (this.recipeBookPendingCloseUnequip) {
            this.recipeBookPendingCloseUnequip = false;
            this.leftHandItem = 'none';
          }
          this.emitHud();
        }
      }
      if (this.recipeBookFlipProgress > 0) {
        this.recipeBookFlipProgress = Math.min(
          1,
          this.recipeBookFlipProgress + dt / BESTIARY_PAGE_FLIP_DURATION
        );
        if (this.recipeBookFlipProgress >= 1) {
          this.recipeBookFlipProgress = 0;
          this.emitHud();
        }
      }
    }

    if (this.recentBadgeTimer > 0) {
      this.recentBadgeTimer -= dt;
      if (this.recentBadgeTimer <= 0) {
        this.recentBadgeTimer = 0;
        this.recentBadgeUnlock = null;
      }
    }

    this.townVisitCheckTimer += dt;
    if (this.townVisitCheckTimer >= 0.5) {
      this.townVisitCheckTimer = 0;
      for (const town of TOWN_METADATA) {
        if (
          !this.achievementState.stats.visitedTowns.includes(town.id) &&
          Math.hypot(this.body.x - town.center.x, this.body.z - town.center.z) <= 35
        ) {
          this.recordAchievementUpdate((s) => {
            if (s.visitedTowns.includes(town.id)) return false;
            s.visitedTowns.push(town.id);
            return true;
          });
        }
      }
    }

    const prevPhase = computeAtmosphere(this.hourFloat).phase;
    const cycleRate =
      GAME_HOURS_PER_SECOND * DIFFICULTY_PROFILES[this.settings.difficulty].cycleSpeedMult;
    const hearthStep = stepCabinHearthFuel(this.cabinFireState, dt * cycleRate);
    this.cabinFireState = hearthStep.nextState;
    if (hearthStep.extinguishedNow) {
      this.syncCauldronVisuals();
      this.showToast(
        this.t(
          'A fogueira da cabana apagou! O caldeirão esfriou — pegue gravetos na floresta para reacender.',
          'The cabin hearth went out! The cauldron cooled — gather sticks in the forest to relight it.'
        )
      );
    } else if (hearthStep.autoConsumedFromShed > 0) {
      this.world.syncWoodShed(this.cabinFireState.shedSticks);
    }
    const hearthLitNow = isCabinHearthLit(this.cabinFireState);
    const stepped = advanceGameHour(this.hourFloat, dt, cycleRate);
    this.hourFloat = stepped.hourFloat;
    this.checkUrgentOrderExpirations();
    const nextAtmo = computeAtmosphere(this.hourFloat);
    const prevSeason = getSeasonForDay(this.day);
    if (nextAtmo.phase !== prevPhase) {
      if (nextAtmo.phase === 'Anoitecer' && prevPhase === 'Tarde') {
        this.hardNightTracker = createInitialHardNightTracker();
      }
      if (nextAtmo.phase === 'Manhã' && prevPhase === 'Madrugada') {
        this.day += 1;
        const nextSeason = getSeasonForDay(this.day);
        if (nextSeason !== prevSeason) {
          const seasonTitle = getSeasonLabel(nextSeason, this.settings.language);
          this.showToast(
            this.t(
              `Uma nova estação começou: ${seasonTitle}!`,
              `A new season has begun: ${seasonTitle}!`
            )
          );
        }
        syncTownRecipientsForDay(this.world.townResidents, this.day);
        this.recordAchievementUpdate((s) => {
          s.daysCompleted += 1;
          return true;
        }, true);
        const fireNight = advanceCabinFireNight(this.cabinFireState);
        this.cabinFireState = fireNight.nextState;
        if (
          fireNight.extinguished &&
          this.coldImmunityTimer <= 0 &&
          !this.wearingMushroomCoat &&
          !this.coldState.hasCold
        ) {
          this.coldState.pendingCold = true;
        }
        const coldTransition = resolveDayTransitionCold(this.coldState);
        this.sneezeCooldown = coldTransition.hasCold ? rollNextSneezeDelay() : 0;
        this.sneezeAnimTimer = 0;
        this.syncEffectiveColdCaps(true);
        this.syncCabinFireVisuals();
        this.persistColdState();
        const hydrationTransition = advanceDragonflyHydrationNight(this.dragonflyCare);
        this.dragonflyCare = hydrationTransition.nextState;
        this.world.syncWaterWell(this.dragonflyCare.wellBucketState);
        for (const bed of this.gardenBeds) {
          advanceGardenBedNight(bed);
        }
        regenerateEmptySignatureGardenBeds(this.gardenBeds);
        this.syncAllGardenVisuals();
        this.berryCooldowns.clear();
        this.fruitTreeCooldowns.clear();
        this.world.resetNatureInteractables();
        this.world.resetWorldBats();
        this.world.wildPlants.forEach((wp) => {
          wp.harvested = false;
          wp.group.visible = true;
        });
        const undeliveredBeforeDawn = this.activeContractOrderIds
          .map((id) => this.deliveries.find((d) => d.id === id && !d.delivered) ?? null)
          .filter((d): d is DeliveryOrder => d !== null)
          .map((d) => ({ ...d }));
        const dawnCanceled = cancelUndeliveredOrdersOnSleep({
          day: this.day,
          completedDeliveriesCount: this.completedDeliveriesCount,
          nextOrderSequence: this.nextOrderSequence,
          previousDeliveries: this.deliveries,
          activeContractOrderIds: this.activeContractOrderIds,
          carriedParcels: this.carriedParcels,
          craftedPotions: this.craftedPotions,
          packingBenchPotions: this.packingBenchPotions,
          droppedParcel: this.droppedParcel,
          stolenParcel: this.stolenParcel,
        });
        this.deliveries = dawnCanceled.deliveries;
        this.activeContractOrderIds = dawnCanceled.activeContractOrderIds;
        this.activeContractOrderId = dawnCanceled.activeContractOrderId;
        this.carriedParcels = dawnCanceled.carriedParcels;
        this.packedBoxes = dawnCanceled.packedBoxes;
        this.craftedPotions = dawnCanceled.craftedPotions;
        this.packingBenchPotions = dawnCanceled.packingBenchPotions;
        this.packingBenchPotionId = null;
        this.droppedParcel = dawnCanceled.droppedParcel;
        this.stolenParcel = dawnCanceled.stolenParcel;
        this.droppedBoxTownId = dawnCanceled.droppedBoxTownId;
        this.thiefStolenTownId = dawnCanceled.thiefStolenTownId;
        this.nextOrderSequence = dawnCanceled.nextOrderSequence;
        this.activeOrderBoardTarget = null;
        this.highlightedOrderBoardSlot = null;
        this.world.droppedParcelGroup.visible = false;
        if (undeliveredBeforeDawn.length > 0) {
          for (const failedOrd of undeliveredBeforeDawn) {
            this.townReputation = adjustTownReputation(
              this.townReputation,
              failedOrd.townId,
              REP_FAILED_ORDER
            ).next;
          }
          this.syncTownCrystalsVisual();
          this.triggerOrderStampCutscene('failed', undeliveredBeforeDawn, 'sleep', false);
        }
        this.syncPackingCrateVisual(false);
        this.syncActiveParcelVisual();
        this.syncDeliveryVisuals();
        syncTownVillagerOrders(this.world.townResidents, this.deliveries);
        this.syncOrderBoardVisual();
        this.syncBackpackContents();
        let dawnToast = hydrationTransition.becameDehydrated
          ? this.t(
              `Dia ${this.day} amanheceu! A libélula ficou 2 dias sem água e perdeu o voo rápido [Shift] — hidrate-a no poço.`,
              `Day ${this.day} dawned! The dragonfly went 2 days without water and lost [Shift] fast flight — hydrate it from the well.`
            )
          : coldTransition.becameCold
          ? getColdWakeupToast(this.settings.language)
          : coldTransition.recovered
          ? this.t(
              `Dia ${this.day} amanheceu! Seu resfriado passou com o amanhecer.`,
              `Day ${this.day} has dawned! Your cold cleared up with the morning sun.`
            )
          : this.t(
              `Dia ${this.day} amanheceu! Aproveite o dia para coletar ingredientes na floresta.`,
              `Day ${this.day} has dawned! Spend the daylight foraging ingredients in the woods.`
            );
        if (dawnCanceled.canceledOrderCount > 0) {
          dawnToast +=
            dawnCanceled.refundedPotionCount > 0
              ? this.t(
                  ` ${dawnCanceled.canceledOrderCount} pedido(s) não entregue(s) foram cancelados e ${dawnCanceled.refundedPotionCount} poção(ões) voltaram para a bolsa.`,
                  ` ${dawnCanceled.canceledOrderCount} undelivered order(s) were canceled and ${dawnCanceled.refundedPotionCount} potion(s) returned to your bag.`
                )
              : this.t(
                  ` ${dawnCanceled.canceledOrderCount} pedido(s) não entregue(s) foram cancelados.`,
                  ` ${dawnCanceled.canceledOrderCount} undelivered order(s) were canceled.`
                );
        }
        if (!coldTransition.becameCold && coldTransition.hasCold) {
          dawnToast += this.t(
            ` Resfriado (${coldTransition.coldNightsRemaining}/${COLD_DURATION_NIGHTS} noites restantes).`,
            ` Cold (${coldTransition.coldNightsRemaining}/${COLD_DURATION_NIGHTS} night(s) remaining).`
          );
        }
        if (fireNight.extinguished) {
          dawnToast += this.t(
            ' A fogueira da cabana apagou!',
            ' The cabin hearth went out!'
          );
        }
        this.showToast(dawnToast);
        this.persistRaincoatState();
        this.persistMushroomCoatState();
        this.notifyProgressChanged(true);
      }
    }
    const curNightPeriod = isNightPeriod(this.hourFloat);
    if (this.lastSyncedBoardNight !== curNightPeriod) {
      this.syncOrderBoardVisual();
    }
    if (!this.prevNightPeriodForCampfires && curNightPeriod) {
      this.relocateCampfiresForNight();
    }
    this.prevNightPeriodForCampfires = curNightPeriod;

    let yawDelta = this.pendingYawDelta;
    this.pendingYawDelta = 0;
    let pitchDelta = this.pendingPitchDelta;
    this.pendingPitchDelta = 0;

    if (this.keysHeld.has('ArrowLeft')) yawDelta += 1.9 * dt;
    if (this.keysHeld.has('ArrowRight')) yawDelta -= 1.9 * dt;

    let amanitaTriggeredThisFrame = false;
    if (this.amanitaStaging.active) {
      const staged = stepAmanitaStaging(this.amanitaStaging, dt);
      this.amanitaStaging = staged.next;
      if (staged.completed) {
        amanitaTriggeredThisFrame = this.triggerNarrativeCutscene('amanita_workshop', {
          allowAlreadyMarked: true,
        });
      }
    }

    if (this.skyTitleState.active) {
      this.skyTitleState = stepSkyTitleCutscene(this.skyTitleState, dt);
      this.skyTitleMat.opacity = this.skyTitleState.opacity;
      this.skyTitleMesh.visible = this.skyTitleState.active && this.skyTitleState.opacity > 0.005;
      if (this.skyTitleMesh.visible) {
        this.skyTitleMesh.lookAt(
          this.camera.position.x,
          this.skyTitleMesh.position.y,
          this.camera.position.z
        );
      }
    }

    const skyTitleLocked = this.skyTitleState.active && this.skyTitleState.movementLocked;
    const roadGiantCutsceneLocked =
      this.roadGiantState.phase === 'pass_cutscene' ||
      this.roadGiantState.phase === 'crush_cutscene';
    const freezeInputForScriptedScene =
      pickingUpStudyKit ||
      roadGiantCutsceneLocked ||
      this.amanitaStaging.active ||
      amanitaTriggeredThisFrame ||
      skyTitleLocked;

    if (this.amanitaStaging.active) {
      yawDelta = 0;
      pitchDelta = 0;
      this.body.yaw = this.amanitaStaging.baseYaw + this.amanitaStaging.yawOffset;
      this.body.pitch = THREE.MathUtils.clamp(
        this.amanitaStaging.basePitch + this.amanitaStaging.pitchOffset,
        -1.25,
        1.25
      );
      this.body.vx = 0;
      this.body.vz = 0;
      this.jumpJustPressed = false;
      this.interactJustPressed = false;
      this.struggleJustPressed = false;
      this.useOilFlaskJustPressed = false;
      this.useSoundFlaskJustPressed = false;
      this.useSweetJustPressed = false;
      this.useSprintTonicJustPressed = false;
      this.useHotTeaJustPressed = false;
      this.useWarmElixirJustPressed = false;
    } else if (skyTitleLocked) {
      yawDelta = 0;
      pitchDelta = 0;
      this.pendingYawDelta = 0;
      this.pendingPitchDelta = 0;
      const yawDiff = normalizeAngleRad(this.skyTitleState.targetYaw - this.body.yaw);
      this.body.yaw += yawDiff * (1 - Math.exp(-3.8 * dt));
      this.body.pitch +=
        (this.skyTitleState.targetPitch - this.body.pitch) * (1 - Math.exp(-3.4 * dt));
      this.body.vx = 0;
      this.body.vz = 0;
      this.jumpJustPressed = false;
      this.interactJustPressed = false;
      this.struggleJustPressed = false;
      this.useOilFlaskJustPressed = false;
      this.useSoundFlaskJustPressed = false;
      this.useSweetJustPressed = false;
      this.useSprintTonicJustPressed = false;
      this.useHotTeaJustPressed = false;
      this.useWarmElixirJustPressed = false;
    } else if (pickingUpStudyKit) {
      yawDelta = 0;
      pitchDelta = 0;
      this.body.pitch += (-0.04 - this.body.pitch) * (1 - Math.exp(-3.2 * dt));
      this.jumpJustPressed = false;
      this.interactJustPressed = false;
      this.struggleJustPressed = false;
      this.useOilFlaskJustPressed = false;
      this.useSoundFlaskJustPressed = false;
      this.useSweetJustPressed = false;
      this.useSprintTonicJustPressed = false;
      this.useHotTeaJustPressed = false;
      this.useWarmElixirJustPressed = false;
    } else if (roadGiantCutsceneLocked) {
      yawDelta = 0;
      pitchDelta = 0;
      this.body.vx = 0;
      this.body.vz = 0;
      if (this.body.isMounted) {
        this.body.vy = 0;
      }
      this.jumpJustPressed = false;
      this.interactJustPressed = false;
      this.struggleJustPressed = false;
      this.useOilFlaskJustPressed = false;
      this.useSoundFlaskJustPressed = false;
      this.useSweetJustPressed = false;
      this.useSprintTonicJustPressed = false;
      this.useHotTeaJustPressed = false;
      this.useWarmElixirJustPressed = false;
    } else {
      this.body.yaw += yawDelta;
      this.body.pitch = THREE.MathUtils.clamp(this.body.pitch + pitchDelta, -1.25, 1.25);
    }

    const kbForward =
      (this.isActionKeyHeld('moveForward') ? 1 : 0) -
      (this.isActionKeyHeld('moveBackward') ? 1 : 0);
    const kbStrafe =
      (this.isActionKeyHeld('moveRight') ? 1 : 0) -
      (this.isActionKeyHeld('moveLeft') ? 1 : 0);
    const forward = freezeInputForScriptedScene
      ? 0
      : Math.max(-1, Math.min(1, kbForward + this.touchMoveForward));
    const strafe = freezeInputForScriptedScene
      ? 0
      : Math.max(-1, Math.min(1, kbStrafe + this.touchMoveStrafe));
    const sprint =
      !freezeInputForScriptedScene &&
      (this.isActionKeyHeld('sprint') || this.touchSprintActive);
    const kbAscend =
      (this.isActionKeyHeld('jump') ? 1 : 0) -
      (this.keysHeld.has('ControlLeft') ||
      this.keysHeld.has('ControlRight') ||
      this.keysHeld.has('KeyC')
        ? 1
        : 0);
    const touchAscend = (this.touchJumpHeld ? 1 : 0) - (this.touchDescendHeld ? 1 : 0);
    const ascend = freezeInputForScriptedScene ? 0 : Math.max(-1, Math.min(1, kbAscend + touchAscend));

    this.sprintBoostTimer = Math.max(0, this.sprintBoostTimer - dt);
    this.coldImmunityTimer = Math.max(0, this.coldImmunityTimer - dt);
    this.berrySpeedTimer = Math.max(0, this.berrySpeedTimer - dt);
    this.berryRegenTimer = Math.max(0, this.berryRegenTimer - dt);
    this.berryJumpTimer = Math.max(0, this.berryJumpTimer - dt);
    if (this.berryRegenTimer > 0) {
      this.health = Math.min(this.maxHealth, this.health + 4 * dt);
      this.stamina = Math.min(this.maxStamina, this.stamina + 18 * dt);
      if (this.stamina >= 15) {
        this.body.staminaExhausted = false;
      }
    }
    this.campfireToastCooldown = Math.max(0, this.campfireToastCooldown - dt);
    this.takeoffGraceTimer = Math.max(0, this.takeoffGraceTimer - dt);
    this.fragileBreakCooldown = Math.max(0, this.fragileBreakCooldown - dt);
    this.ceilingToastCooldown = Math.max(0, this.ceilingToastCooldown - dt);
    this.dehydratedSprintToastCooldown = Math.max(0, this.dehydratedSprintToastCooldown - dt);
    this.bucketPourAnimTimer = Math.max(0, this.bucketPourAnimTimer - dt);
    this.coatEquipAnimTimer = Math.max(0, this.coatEquipAnimTimer - dt);
    this.world.updateCoatRackVisuals(dt);
    const flightMods = getDragonflyFlightModifiers(this.upgrades);
    const dragonflySprintReady = canDragonflySprint(this.dragonflyCare);

    const struggleInput = this.struggleJustPressed || this.jumpJustPressed;
    this.struggleJustPressed = false;
    const preStepVy = this.body.vy;
    const prevWaterZone = this.waterZone;
    const inCabinBefore =
      Math.hypot(this.body.x - CABIN_CENTER.x, this.body.z - CABIN_CENTER.z) < 4.5;
    const currentSeason = getSeasonForDay(this.day);
    const rainExposurePre = computeRainExposureModifiers(
      this.weatherState.rainIntensity,
      inCabinBefore,
      this.wearingRaincoat,
      currentSeason
    );
    syncCabinDoorCollider(
      this.cabinDoorCollider,
      this.world.cabinDecor.getDoorOpenProgress()
    );
    const ctrlHeld = this.keysHeld.has('ControlLeft') || this.keysHeld.has('ControlRight');
    if (this.body.isMounted || this.waterZone === 'deep') {
      this.crouchToggled = false;
    }
    const wantsCrouch =
      !pickingUpStudyKit &&
      !this.body.isMounted &&
      this.waterZone !== 'deep' &&
      (this.crouchToggled || (ctrlHeld && !this.ctrlConsumedUntoggle));

    const wasGroundedPreStep = this.body.grounded;
    const moveInputParams = {
      forward,
      strafe,
      sprint,
      crouching: wantsCrouch,
      jumpJustPressed: this.jumpJustPressed,
      jumpHeld: this.isActionKeyHeld('jump') || this.touchJumpHeld,
      ascend,
      sprintBoostActive: this.sprintBoostTimer > 0,
      dragonflySpeedMult: flightMods.speedMult,
      dragonflyAgilityMult: flightMods.agilityMult,
      dragonflyMaxAltitude: flightMods.maxAltitude,
      dragonflyCanSprint: dragonflySprintReady,
      walkSpeedMult:
        rainExposurePre.walkSpeedMult *
        (this.coldState.hasCold && !this.wearingMushroomCoat ? COLD_WALK_SPEED_MULT : 1) *
        (this.berrySpeedTimer > 0 ? 1.22 : 1),
      jumpVelocityMult: this.berryJumpTimer > 0 ? 1.22 : 1,
      staminaRegenMult:
        (this.coldState.hasCold && !this.wearingMushroomCoat ? COLD_STAMINA_REGEN_MULT : 1) *
        (this.nearCampfireWarmth ? 1.35 : 1),
      maxStamina: this.maxStamina,
    };
    const climbingBunkLadder =
      this.coopBunkCollidersActive &&
      !this.body.isMounted &&
      stepBunkLadderClimb(
        this.body,
        {
          forward,
          strafe,
          ascend,
          crouching: wantsCrouch,
          jumpHeld: this.isActionKeyHeld('jump') || this.touchJumpHeld,
        },
        dt
      );
    const moveRes =
      climbingBunkLadder
        ? {
            stamina: this.stamina,
            jumped: false,
            landed: false,
            hitCeiling: false,
            waterZone: 'dry' as const,
            submergedEye: false,
          }
        : this.body.isMounted && this.activeMountKind === 'giant_frog'
        ? (() => {
            const fRes = stepGiantFrogMovement(
              this.body,
              moveInputParams,
              dt,
              this.colliders,
              this.stamina
            );
            return {
              ...fRes,
              hitCeiling: false,
              submergedEye: false,
            };
          })()
        : stepPlayerMovement(this.body, moveInputParams, dt, this.colliders, this.stamina);
    this.stamina = moveRes.stamina;
    this.waterZone = moveRes.waterZone;
    this.submergedEye = moveRes.submergedEye;
    if (this.waterZone === 'deep') {
      this.crouchToggled = false;
    }
    const targetCrouchProgress =
      this.body.isCrouching && !this.body.isMounted && this.waterZone !== 'deep' ? 1 : 0;
    this.crouchProgress +=
      (targetCrouchProgress - this.crouchProgress) * (1 - Math.exp(-12 * dt));
    if (moveRes.jumped && !this.body.isMounted) {
      this.protagonistJumpPrepTimer = 0.11;
      this.protagonistLandingImpact = 0;
      this.protagonistJumpParity = this.protagonistJumpParity === 1 ? -1 : 1;
    }
    this.protagonistJumpPrepTimer = Math.max(0, this.protagonistJumpPrepTimer - dt);
    if (!wasGroundedPreStep && this.body.grounded && !this.body.isMounted) {
      const impactVy = Math.max(-preStepVy, -this.prevProtagonistAirVy);
      if (impactVy > 1.5) {
        this.protagonistLandingImpact = Math.min(1, Math.max(0.42, impactVy / 7.2));
      }
    } else {
      this.protagonistLandingImpact *= Math.exp(-9.5 * dt);
      if (this.protagonistLandingImpact < 0.004) {
        this.protagonistLandingImpact = 0;
      }
    }
    this.prevProtagonistGrounded = this.body.grounded;
    this.prevProtagonistAirVy = this.body.grounded ? 0 : this.body.vy;
    if (prevWaterZone === 'dry' && moveRes.waterZone !== 'dry' && !this.body.isMounted) {
      this.audio.playFootstep('water', 1.15);
    }
    this.updateNatureCooldownsAndWalkCollect(dt);
    this.jumpJustPressed = false;

    if (
      this.body.isMounted &&
      sprint &&
      !dragonflySprintReady &&
      Math.hypot(forward, strafe) > 0.08 &&
      this.dehydratedSprintToastCooldown <= 0
    ) {
      this.dehydratedSprintToastCooldown = 6.5;
      this.showToast(
        this.t(
          'A libélula está com sede (2 dias sem água)! Dê água a ela com o balde do poço para restaurar o voo rápido [Shift].',
          'The dragonfly is thirsty (2 days without water)! Give it water with the well bucket to restore [Shift] fast flight.'
        )
      );
    }

    const groundAtDf = floorHeightAt(this.body.x, this.body.z);
    const waterAtDf = waterSurfaceHeightAt(this.body.x, this.body.z);
    const overLakeWaterForDf =
      waterAtDf > groundAtDf - 0.05 && sampleLakeStateAt(this.body.x, this.body.z).inLake;
    this.dragonflyGroundRunBlend = this.body.isMounted
      ? computeDragonflyGroundRunBlend(this.body.y - groundAtDf, overLakeWaterForDf)
      : 0;

    if (this.body.walkDistance < this.lastDragonflyStepDist) {
      this.lastDragonflyStepDist = this.body.walkDistance;
    }
    if (
      this.body.isMounted &&
      this.dragonflyGroundRunBlend > 0.55 &&
      Math.hypot(this.body.vx, this.body.vz) > 1.0 &&
      this.body.walkDistance - this.lastDragonflyStepDist > 0.72
    ) {
      this.lastDragonflyStepDist = this.body.walkDistance;
      this.audio.playDragonflyLegStep(
        this.world.dragonflyGroup.position.x,
        this.world.dragonflyGroup.position.y - 0.65,
        this.world.dragonflyGroup.position.z
      );
    }

    if (moveRes.hitCeiling) {
      const ceilingMsg = this.t(
        'Você não consegue voar mais que isso',
        'You cannot fly any higher than this'
      );
      if (this.ceilingToastCooldown <= 0 || this.toastMessage !== ceilingMsg) {
        this.showToast(ceilingMsg);
        this.ceilingToastCooldown = 1.6;
      }
    }

    if (moveRes.jumped) this.audio.playJump();
    if (moveRes.landed) {
      const surface = detectFootstepSurface(this.body.x, this.body.z);
      this.audio.playFootstep(surface, 1.35);
      this.trauma = Math.min(1, this.trauma + 0.14);
      if (!this.body.isMounted && preStepVy < -10.5 && this.fragileBreakCooldown <= 0) {
        this.handleBoxImpactBreakage('fall');
      }
    }

    if (this.body.walkDistance < this.lastStepDist) {
      this.lastStepDist = this.body.walkDistance;
    }
    if (
      this.body.grounded &&
      !this.body.isMounted &&
      this.body.walkDistance - this.lastStepDist > 1.08
    ) {
      this.lastStepDist = this.body.walkDistance;
      const surface = detectFootstepSurface(this.body.x, this.body.z);
      const speedRatio = Math.hypot(this.body.vx, this.body.vz) / WALK_SPEED;
      const stealthStepMult = this.body.isCrouching ? 0.42 : 1;
      this.audio.playFootstep(
        surface,
        Math.max(0.32, Math.min(1.22, speedRatio) * stealthStepMult)
      );
    }

    const inCabin = Math.hypot(this.body.x - CABIN_CENTER.x, this.body.z - CABIN_CENTER.z) < 4.5;
    const inCabinSafeZone = isPointInCabinSafeZone(this.body.x, this.body.z);
    if (
      !this.tutorialCompleted &&
      !this.tutorialReturnedToCabin &&
      !this.body.isMounted &&
      inCabin &&
      (this.completedDeliveriesCount > 0 || this.deliveries.some((d) => d.delivered))
    ) {
      this.tutorialReturnedToCabin = true;
    }
    const inTownSanctuary = TOWN_METADATA.some(
      (t) => Math.hypot(this.body.x - t.center.x, this.body.z - t.center.z) < 35.0
    );
    const isNightNow = isNightPeriod(this.hourFloat);
    if (isNightNow && !inCabin) {
      this.hardNightTracker.spentNightOutsideSeconds += dt;
      if (
        this.weatherState.rainIntensity > 0.1 ||
        (this.weatherState.snowIntensity ?? 0) > 0.1 ||
        this.coldState.exposure > 8 ||
        this.coldState.hasCold
      ) {
        this.hardNightTracker.facedColdOrRain = true;
      }
    }
    if (
      this.activeEncounter !== null ||
      this.isBeingDragged ||
      this.roadGiantState.phase !== 'idle'
    ) {
      this.hardNightTracker.encounteredMonster = true;
    }

    if (this.pendingBestiary10Cutscene) {
      this.bestiary10DelayTimer = Math.max(0, this.bestiary10DelayTimer - dt);
      if (
        this.bestiary10DelayTimer <= 0 &&
        this.mode === 'playing' &&
        !this.wakeCutscene.active &&
        !this.blackCutscene.active &&
        !this.amanitaStaging.active &&
        this.activeStation === 'none' &&
        this.activeDialogue === null &&
        this.activeOverlay === 'none' &&
        !this.polaroidViewfinderActive &&
        !this.isBeingDragged &&
        this.jumpscareTimer <= 0
      ) {
        this.pendingBestiary10Cutscene = false;
        this.triggerNarrativeCutscene('bestiary_10_monsters');
      }
    }

    const canEvaluateWorldNarrative =
      this.mode === 'playing' &&
      !this.wakeCutscene.active &&
      !this.blackCutscene.active &&
      !this.amanitaStaging.active &&
      this.activeStation === 'none' &&
      this.activeDialogue === null &&
      this.activeOverlay === 'none' &&
      this.backpackPhase === 'closed' &&
      this.mirrorFocusPhase === 'idle' &&
      this.crystalFocusPhase === 'idle' &&
      this.roadGiantState.phase === 'idle' &&
      !this.isBeingDragged &&
      this.jumpscareTimer <= 0;

    if (canEvaluateWorldNarrative) {
      if (!inCabin && isNightNow && !this.hasSeenNarrative('title_sky') && !this.skyTitleState.active) {
        this.narrativeCutscenesSeen = markNarrativeCutsceneSeen(
          this.narrativeCutscenesSeen,
          'title_sky'
        );
        const dfPos = this.world.dragonflyGroup.position;
        const dx = dfPos.x - this.body.x;
        const dz = dfPos.z - this.body.z;
        const horizDist = Math.hypot(dx, dz);
        const dirX = horizDist > 0.25 ? dx / horizDist : -Math.sin(this.body.yaw);
        const dirZ = horizDist > 0.25 ? dz / horizDist : -Math.cos(this.body.yaw);
        const prelimTitleX = this.body.x + dirX * SKY_TITLE_DISTANCE;
        const prelimTitleZ = this.body.z + dirZ * SKY_TITLE_DISTANCE;
        const framing = computeSkyTitleFraming({
          playerX: this.body.x,
          playerEyeY: this.body.y + PLAYER_EYE_HEIGHT,
          playerZ: this.body.z,
          dragonflyX: dfPos.x,
          dragonflyY: dfPos.y,
          dragonflyZ: dfPos.z,
          fallbackYaw: this.body.yaw,
          titleGroundY: groundHeightAt(prelimTitleX, prelimTitleZ),
        });
        this.skyTitleState = startSkyTitleCutscene({
          targetYaw: framing.targetYaw,
          targetPitch: framing.targetPitch,
        });
        this.body.vx = 0;
        this.body.vz = 0;
        this.updateSkyTitleTexture();
        this.skyTitleMesh.position.set(framing.titleX, framing.titleY, framing.titleZ);
        this.skyTitleMesh.lookAt(this.body.x, framing.titleY, this.body.z);
        this.syncSkyTitleScale();
        this.skyTitleMat.opacity = 0;
        this.skyTitleMesh.visible = true;
        this.notifyProgressChanged(false);
      } else if (
        !this.body.isMounted &&
        isPointInAmanitaWorkshop(this.body.x, this.body.z) &&
        !this.hasSeenNarrative('amanita_workshop')
      ) {
        this.narrativeCutscenesSeen = markNarrativeCutsceneSeen(
          this.narrativeCutscenesSeen,
          'amanita_workshop'
        );
        this.amanitaStaging = startAmanitaStaging(this.body.yaw, this.body.pitch);
        this.keysHeld.clear();
        this.notifyProgressChanged(false);
      } else if (
        isPointAtThreeKeysAltar(this.body.x, this.body.z) &&
        !this.hasSeenNarrative('three_keys_altar')
      ) {
        this.triggerNarrativeCutscene('three_keys_altar');
      } else if (
        !this.body.isMounted &&
        isPointInMirrorMeetingHall(this.body.x, this.body.z) &&
        !this.hasSeenNarrative('mirror_meeting_hall')
      ) {
        this.triggerNarrativeCutscene('mirror_meeting_hall');
      } else if (
        canTriggerForestNightDay7({
          day: this.day,
          isNight: isNightNow,
          inCabinSafeZone,
          inTownSanctuary,
          skyTitleActive: this.skyTitleState.active,
          distFromCabin: Math.hypot(this.body.x - CABIN_CENTER.x, this.body.z - CABIN_CENTER.z),
          alreadySeen: this.hasSeenNarrative('forest_night_day7'),
        })
      ) {
        this.triggerNarrativeCutscene('forest_night_day7');
      }
    }

    const nightFactor = isNightNow
      ? Math.min(1, Math.max(nextAtmo.starAlpha, computeNightEscalation(this.hourFloat, 1)))
      : 0;
    this.audio.updateAmbience(
      dt,
      nightFactor,
      !inCabin && !inTownSanctuary,
      inCabin,
      this.cauldronIngredients.length > 0,
      hearthLitNow
    );

    this.updateWeather(dt, isDragonflyFlightWindow(this.hourFloat), !inCabin);

    const activeSeason = getSeasonForDay(this.day);
    const rainExposure = computeRainExposureModifiers(
      this.weatherState.rainIntensity,
      inCabin,
      this.wearingRaincoat,
      activeSeason
    );
    const targetSoaked = rainExposure.soakedIntensity;
    this.soakedIntensity +=
      (targetSoaked - this.soakedIntensity) * (1 - Math.exp(-(targetSoaked > 0 ? 4.5 : 2.8) * dt));
    if (this.soakedIntensity < 0.01) this.soakedIntensity = 0;

    let nearestCampfirePos: { x: number; y: number; z: number } | null = null;
    let nearestCampfireDist = Infinity;
    let nearestCampfireAudioDist = Infinity;
    for (const pos of this.campfirePositions) {
      const horiz = Math.hypot(this.body.x - pos.x, this.body.z - pos.z);
      const vert = Math.abs(this.body.y - pos.y);
      const dist3d = Math.hypot(horiz, vert);
      if (dist3d < nearestCampfireAudioDist) {
        nearestCampfireAudioDist = dist3d;
        nearestCampfirePos = pos;
      }
      if (vert <= 4.2 && horiz < nearestCampfireDist) {
        nearestCampfireDist = horiz;
      }
    }
    this.audio.updateCampfireAudio(dt, nearestCampfirePos, nearestCampfireAudioDist, inCabin);

    const wasNearCampfire = this.nearCampfireWarmth;
    const campfireWarmth = stepCampfireProximityWarmth({
      distToNearest: inCabin ? Infinity : nearestCampfireDist,
      currentImmunity: this.coldImmunityTimer,
      coldState: this.coldState,
      soakedIntensity: this.soakedIntensity,
      dt,
    });
    this.nearCampfireWarmth = campfireWarmth.inWarmthZone;
    this.coldImmunityTimer = campfireWarmth.nextImmunity;
    this.soakedIntensity = campfireWarmth.nextSoaked;
    if (campfireWarmth.inWarmthZone && !wasNearCampfire && this.campfireToastCooldown <= 0) {
      this.campfireToastCooldown = 10;
      this.audio.playCampfireWarmthBoost();
      this.showToast(
        this.t(
          'Fogueira da floresta: o calor aquece você e restaura a imunidade ao frio!',
          'Forest campfire: the warmth dries you off and restores cold immunity!'
        )
      );
    }

    this.cabinColdToastCooldown = Math.max(0, this.cabinColdToastCooldown - dt);
    const coldStep = stepRainColdExposure(
      this.coldState,
      {
        rainIntensity: this.weatherState.rainIntensity,
        snowIntensity: this.weatherState.snowIntensity ?? 0,
        season: activeSeason,
        isInsideCabin: inCabin,
        wearingRaincoat: this.wearingRaincoat,
        wearingMushroomCoat: this.wearingMushroomCoat,
        coldImmune: this.coldImmunityTimer > 0,
        cabinHearthLit: hearthLitNow,
        nearCampfire: this.nearCampfireWarmth,
        isNight: isNightNow,
      },
      dt
    );
    if (coldStep.justCrossedThreshold) {
      this.persistColdState();
      this.showToast(
        inCabin && !hearthLitNow
          ? this.t(
              'A cabana esfriou sem fogueira e você pegou friagem! Reacenda com gravetos.',
              'The cabin froze without a hearth fire and you caught a chill! Relight with sticks.'
            )
          : activeSeason === 'winter'
          ? this.t(
              'O frio cortante do inverno congelou você! Use o Casaco de Cogumelos ou fogueiras.',
              'The biting winter frost chilled you through! Wear the Mushroom Coat or warm up by a fire.'
            )
          : this.wearingRaincoat
          ? this.t(
              'Mesmo com a capa, você pegou frio e umidade demais na chuva...',
              'Even with the raincoat, you absorbed too much chill and dampness in the storm...'
            )
          : this.t(
              'Você ficou tempo demais na chuva sem proteção e pegou friagem...',
              'You stayed out in the rain too long unprotected and caught a chill...'
            )
      );
    } else {
      if (
        inCabin &&
        !hearthLitNow &&
        this.coldImmunityTimer <= 0 &&
        !this.wearingMushroomCoat &&
        !this.coldState.hasCold &&
        !this.coldState.pendingCold &&
        this.cabinColdToastCooldown <= 0
      ) {
        this.cabinColdToastCooldown = 14;
        this.showToast(
          this.t(
            'Você está sentindo frio na cabana! Reacenda a fogueira com gravetos para não pegar resfriado.',
            'You feel cold inside the cabin! Relight the hearth with sticks to avoid catching a cold.'
          )
        );
      }
      if (Math.abs(coldStep.ratePerSec) > 0) {
        this.coldPersistTimer += dt;
        if (this.coldPersistTimer >= 2.0) {
          this.coldPersistTimer = 0;
          this.persistColdState();
        }
      }
    }

    if (this.sneezeAnimTimer > 0) {
      this.sneezeAnimTimer = Math.max(0, this.sneezeAnimTimer - dt);
    }
    if (this.coldState.hasCold) {
      if (this.sneezeCooldown <= 0) {
        this.sneezeCooldown = rollNextSneezeDelay();
      }
      this.sneezeCooldown -= dt;
      if (this.sneezeCooldown <= 0) {
        this.triggerSneeze();
      }
    }

    const effectiveOilMult =
      getLanternDrainMultiplier(this.upgrades) *
      rainExposure.lanternDrainMult *
      (this.body.isMounted ? flightMods.flightOilEfficiencyMult : 1);
    const lightProfile = getLanternLightProfile(
      this.lanternMode,
      this.lanternOil,
      nextAtmo.lanternWarmth,
      inCabin,
      effectiveOilMult,
      this.upgrades.lanternLevel,
      this.settings.language
    );

    this.lanternOil = Math.max(0, this.lanternOil - lightProfile.oilDrainPerSec * dt);
    if (this.lanternOil <= 0 && !this.emberAnnounced) {
      this.emberAnnounced = true;
      this.showToast(
        this.t(
          'Óleo do lampião zerado! Recarregue com [R].',
          'Lantern oil empty! Refill with [R].'
        )
      );
    }

    if (this.useOilFlaskJustPressed) {
      this.useOilFlaskJustPressed = false;
      this.useOilFlask();
    }

    if (this.useSoundFlaskJustPressed) {
      this.useSoundFlaskJustPressed = false;
      if (this.canReturnWateringCanAtSpot()) {
        this.returnWateringCan();
      } else {
        this.useSoundFlask();
      }
    }

    if (this.useSweetJustPressed) {
      this.useSweetJustPressed = false;
      this.useFairySweet();
    }

    if (this.useSprintTonicJustPressed) {
      this.useSprintTonicJustPressed = false;
      this.useSprintTonic();
    }

    if (this.useHotTeaJustPressed) {
      this.useHotTeaJustPressed = false;
      this.useHotTea();
    }

    if (this.useWarmElixirJustPressed) {
      this.useWarmElixirJustPressed = false;
      this.useWarmElixir();
    }

    if (this.healAnimTimer > 0) {
      const healStep = stepHealingPotionAnim(
        this.healAnimTimer,
        dt,
        this.potionsCarried,
        this.health,
        this.maxHealth
      );
      this.healAnimTimer = healStep.nextTimer;
      if (healStep.completed) {
        this.potionsCarried = healStep.nextPotions;
        this.health = healStep.nextHealth;
        this.syncBackpackContents();
        this.emitHud();
      }
    }

    if (this.wateringAnimTimer > 0) {
      this.wateringAnimTimer = Math.max(0, this.wateringAnimTimer - dt);
    }

    this.world.dragonflyGroup.visible = true;

    const speed = Math.hypot(this.body.vx, this.body.vz);
    const lookDelta = Math.abs(yawDelta) + Math.abs(pitchDelta);
    this.updateNightMonsters(
      dt,
      speed,
      lookDelta,
      inCabinSafeZone ||
        inTownSanctuary ||
        this.roadGiantState.phase !== 'idle' ||
        this.blackCutscene.active ||
        this.amanitaStaging.active ||
        skyTitleLocked,
      lightProfile.effectiveState,
      struggleInput
    );

    this.cabinFloorCamLift = THREE.MathUtils.damp(
      this.cabinFloorCamLift,
      this.getTargetCabinFloorLift(),
      16,
      dt
    );
    const onFootEyeHeight = THREE.MathUtils.lerp(
      PLAYER_EYE_HEIGHT,
      PLAYER_CROUCH_EYE_HEIGHT,
      this.crouchProgress
    );
    const mountEyeHeight =
      this.activeMountKind === 'giant_frog'
        ? GIANT_FROG_FIRST_PERSON_EYE_HEIGHT
        : PLAYER_MOUNT_EYE_HEIGHT;
    const currentEyeY =
      this.body.y +
      (this.body.isMounted ? mountEyeHeight : this.cabinFloorCamLift + onFootEyeHeight);

    const roadGiantOverlayBlocking =
      this.activeStation !== 'none' ||
      this.activeDialogue !== null ||
      this.activeOverlay !== 'none' ||
      this.backpackPhase !== 'closed' ||
      this.polaroidViewfinderActive ||
      this.bestiaryBookPhase !== 'closed' ||
      this.recipeBookPhase !== 'closed';
    if (this.roadGiantState.phase === 'idle') {
      const roadNear = nearestRoadPoint(this.body.x, this.body.z);
      if (
        canTriggerRoadGiantEncounter(this.roadGiantState, {
          day: this.day,
          isNight: isNightNow,
          inCabinSafeZone,
          inTownZone: inTownSanctuary,
          distanceToRoad: roadNear.dist,
          hasActiveModal: roadGiantOverlayBlocking,
          wakeCutsceneActive: this.wakeCutscene.active,
          jumpscareActive: this.jumpscareTimer > 0,
          isBeingDragged: this.isBeingDragged,
        })
      ) {
        if (speed > 0.45) {
          this.roadGiantState.roadNightTravelTimer += dt;
        }
        if (this.roadGiantState.roadNightTravelTimer >= this.roadGiantState.nextTriggerDelaySec) {
          startRoadGiantCrossing(this.roadGiantState, {
            day: this.day,
            playerX: this.body.x,
            playerY: this.body.y,
            playerZ: this.body.z,
            playerEyeY: currentEyeY,
            forwardX: -Math.sin(this.body.yaw),
            forwardZ: -Math.cos(this.body.yaw),
            sideSign: this.day % 2 === 0 ? 1 : -1,
            cameraYaw: this.body.yaw,
            cameraPitch: this.body.pitch,
          });
          this.roadGiantLastHudWarning = this.roadGiantState.showWarning;
          this.roadGiantLastHudBlackout = this.roadGiantState.blackoutScreen;
          this.emitHud();
        }
      }
    }

    let roadGiantStep: RoadGiantStepOutput | null = null;
    if (this.roadGiantState.phase !== 'idle') {
      const playerInputMoving =
        Math.abs(forward) > 0.05 ||
        Math.abs(strafe) > 0.05 ||
        Math.abs(ascend) > 0.05 ||
        this.keysHeld.has('KeyW') ||
        this.keysHeld.has('KeyA') ||
        this.keysHeld.has('KeyS') ||
        this.keysHeld.has('KeyD') ||
        this.keysHeld.has('ArrowUp') ||
        this.keysHeld.has('ArrowDown');
      roadGiantStep = stepRoadGiantEncounter(this.roadGiantState, {
        dt,
        playerX: this.body.x,
        playerY: this.body.y,
        playerZ: this.body.z,
        playerEyeY: currentEyeY,
        playerSpeedHoriz: speed,
        inputMoving: playerInputMoving,
        cameraYaw: this.body.yaw,
        cameraPitch: this.body.pitch,
      });

      for (const ev of roadGiantStep.events) {
        if (ev === 'play_step') {
          this.audio.playRoadGiantFootstep(
            this.roadGiantState.phase === 'crush_cutscene' ? 1.25 : 0.95
          );
          this.trauma = Math.min(1, this.trauma + 0.14);
        } else if (ev === 'play_notice') {
          this.audio.playRoadGiantNotice();
        } else if (ev === 'play_impact') {
          this.audio.playRoadGiantCrushImpact();
          this.audio.silenceDragonflyFlightAudio();
        } else if (ev === 'pass_completed') {
          this.body.yaw = roadGiantStep.restoreYaw;
          this.body.pitch = roadGiantStep.restorePitch;
          this.keysHeld.clear();
          this.touchMoveForward = 0;
          this.touchMoveStrafe = 0;
          this.pendingYawDelta = 0;
          this.pendingPitchDelta = 0;
        } else if (ev === 'trigger_death_restart') {
          this.resetRoadGiantEncounter(true);
          this.handlePlayerDeath();
          return;
        }
      }

      if (
        this.roadGiantLastHudWarning !== this.roadGiantState.showWarning ||
        this.roadGiantLastHudBlackout !== this.roadGiantState.blackoutScreen
      ) {
        this.roadGiantLastHudWarning = this.roadGiantState.showWarning;
        this.roadGiantLastHudBlackout = this.roadGiantState.blackoutScreen;
        this.emitHud();
      }
    }
    animateRoadGiantVisual(this.world.roadGiant, this.roadGiantState);

    const bobFactor =
      this.settings.headBobEnabled && this.body.grounded && !roadGiantCutsceneLocked
        ? Math.min(1, speed / 6.5) * (1 - 0.5 * this.crouchProgress)
        : 0;
    const bobY = Math.sin(this.body.walkDistance * 2.9) * 0.055 * bobFactor;
    const bobX = Math.cos(this.body.walkDistance * 1.45) * 0.03 * bobFactor;

    this.trauma = Math.max(0, this.trauma - dt * 1.8);
    const shake = this.trauma * this.trauma * 0.05;
    const shakeYaw = (Math.random() - 0.5) * shake;
    const shakePitch = (Math.random() - 0.5) * shake;
    const sneezeProgress =
      this.sneezeAnimTimer > 0
        ? Math.min(1, Math.max(0, 1 - this.sneezeAnimTimer / SNEEZE_ANIM_DURATION))
        : 0;
    const sneezeCamPitch =
      sneezeProgress <= 0 || sneezeProgress >= 1
        ? 0
        : sneezeProgress < 0.26
        ? 0.045 * (sneezeProgress / 0.26)
        : -0.095 *
          Math.exp(-3.8 * ((sneezeProgress - 0.26) / 0.74)) *
          Math.sin(((sneezeProgress - 0.26) / 0.74) * Math.PI);

    if (this.deskPickupCamTimer > 0) {
      this.deskPickupCamTimer = Math.max(0, this.deskPickupCamTimer - dt);
    }
    const deskPickupSway =
      this.deskPickupCamTimer > 0
        ? evaluateDeskPickupCameraSway(
            1 - this.deskPickupCamTimer / DESK_PICKUP_ANIM_DURATION
          )
        : null;
    const studyPickupSway =
      this.studyPickupAnimTimer > 0
        ? evaluateStudyPickupCameraSway(
            1 - this.studyPickupAnimTimer / STUDY_PICKUP_ANIM_DURATION
          )
        : null;

    const thirdPersonActive = !roadGiantStep?.overrideCamera && this.isThirdPersonCameraActive();
    const camPitch =
      this.body.pitch +
      shakePitch +
      sneezeCamPitch +
      (deskPickupSway?.pitchOffset ?? 0) +
      (studyPickupSway?.pitchOffset ?? 0);
    const camYaw =
      this.body.yaw +
      shakeYaw +
      (deskPickupSway?.yawOffset ?? 0) +
      (studyPickupSway?.yawOffset ?? 0);
    const camRoll = (deskPickupSway?.rollOffset ?? 0) + (studyPickupSway?.rollOffset ?? 0);

    if (roadGiantStep?.overrideCamera) {
      this.camera.position.set(
        roadGiantStep.camPosX,
        roadGiantStep.camPosY,
        roadGiantStep.camPosZ
      );
      this.roadGiantLookVec.set(
        roadGiantStep.camLookX,
        roadGiantStep.camLookY,
        roadGiantStep.camLookZ
      );
      this.camera.lookAt(this.roadGiantLookVec);
      this.camera.updateMatrixWorld();
    } else if (thirdPersonActive) {
      const ridingFrog = this.body.isMounted && this.activeMountKind === 'giant_frog';
      const effectiveTargetDist =
        this.thirdPersonTargetDist + (ridingFrog ? GIANT_FROG_THIRD_PERSON_EXTRA_DIST : 0);
      const tpPivotEyeY =
        currentEyeY + (ridingFrog ? GIANT_FROG_THIRD_PERSON_EXTRA_HEIGHT : 0);
      this.thirdPersonCurrentDist = THREE.MathUtils.damp(
        this.thirdPersonCurrentDist,
        effectiveTargetDist,
        14,
        dt
      );
      computeThirdPersonCameraPose(
        {
          bodyX: this.body.x,
          bodyY: this.body.y,
          bodyZ: this.body.z,
          pivotEyeY: tpPivotEyeY,
          yaw: camYaw,
          pitch: camPitch,
          desiredDist: this.thirdPersonCurrentDist,
          colliders: this.colliders,
        },
        this.thirdPersonCamOut
      );
      if (this.thirdPersonCamOut.effectiveDist < this.thirdPersonClippedDist) {
        this.thirdPersonClippedDist = this.thirdPersonCamOut.effectiveDist;
      } else {
        this.thirdPersonClippedDist = THREE.MathUtils.damp(
          this.thirdPersonClippedDist,
          this.thirdPersonCamOut.effectiveDist,
          10,
          dt
        );
        if (this.thirdPersonClippedDist < this.thirdPersonCamOut.effectiveDist - 0.005) {
          computeThirdPersonCameraPose(
            {
              bodyX: this.body.x,
              bodyY: this.body.y,
              bodyZ: this.body.z,
              pivotEyeY: tpPivotEyeY,
              yaw: camYaw,
              pitch: camPitch,
              desiredDist: this.thirdPersonClippedDist,
              colliders: this.colliders,
            },
            this.thirdPersonCamOut
          );
        }
      }
      this.camera.position.set(
        this.thirdPersonCamOut.x + bobX * 0.25,
        this.thirdPersonCamOut.y + bobY * 0.25,
        this.thirdPersonCamOut.z
      );
      this.camera.rotation.set(camPitch, camYaw, camRoll, 'YXZ');
      this.camera.updateMatrixWorld();
    } else {
      this.camera.position.set(
        this.body.x + bobX,
        currentEyeY + bobY,
        this.body.z
      );
      this.camera.rotation.set(camPitch, camYaw, camRoll, 'YXZ');
      this.camera.updateMatrixWorld();
    }

    if (this.body.isMounted) {
      if (this.activeMountKind === 'giant_frog') {
        this.syncMountedGiantFrogTransform();
        this.world.dragonflyParcelGroup.visible = false;
      } else {
        this.syncMountedDragonflyTransform(dt, strafe, yawDelta);
      }
    } else {
      this.world.dragonflyGroup.scale.setScalar(1);
      this.world.dragonflyParcelGroup.visible = false;
      this.world.dragonflyRearRackGroup.visible = getDragonflyCargoLevel(this.upgrades) >= 1;
      this.world.dragonflyReinsGroup.visible = false;
    }

    if (this.shouldRenderProtagonistInMainPass()) {
      this.protagonist.group.visible = true;
      this.syncProtagonistMainPose(thirdPersonActive, true);
    } else {
      this.protagonist.group.visible = false;
    }

    if (this.body.isMounted) {
      this.updateMountedReins();
    }

    if (
      pickingUpStudyKit ||
      roadGiantCutsceneLocked ||
      this.amanitaStaging.active ||
      skyTitleLocked ||
      this.blackCutscene.active
    ) {
      this.activePrompt = null;
      this.interactJustPressed = false;
    } else {
      this.gazeRaycastTimer += dt;
      if (this.interactJustPressed || this.gazeRaycastTimer >= 0.065) {
        this.gazeRaycastTimer = 0;
        this.updateGazeInteractables();
      }
      if (this.interactJustPressed) {
        this.interactJustPressed = false;
        this.handleInteract();
      }
    }
    this.world.updateDeskItemPickups(dt, this.camera);

    const uiModalOpened =
      this.activeStation !== 'none' ||
      this.activeDialogue !== null ||
      this.activeOverlay !== 'none' ||
      this.mode !== 'playing';
    this.camera.getWorldDirection(this._forward);
    this._v1.set(0, 1, 0).applyQuaternion(this.camera.quaternion).normalize();
    this.audio.updateListenerPose(
      this.camera.position.x,
      this.camera.position.y,
      this.camera.position.z,
      this._forward.x,
      this._forward.y,
      this._forward.z,
      this._v1.x,
      this._v1.y,
      this._v1.z
    );
    const speed3d = Math.hypot(this.body.vx, this.body.vy, this.body.vz);
    const altitude = Math.max(0, this.body.y - floorHeightAt(this.body.x, this.body.z));
    this.audio.updateDragonflyFlightAudio({
      active: !uiModalOpened,
      mounted: this.body.isMounted,
      speed3d,
      verticalSpeed: this.body.vy,
      bankAngle: this.dragonflyBankAngle,
      boostActive: this.sprintBoostTimer > 0,
      altitude,
      groundRunFactor: this.dragonflyGroundRunBlend,
      dfX: this.world.dragonflyGroup.position.x,
      dfY: this.world.dragonflyGroup.position.y,
      dfZ: this.world.dragonflyGroup.position.z,
      listenerX: this.camera.position.x,
      listenerY: this.camera.position.y,
      listenerZ: this.camera.position.z,
    });
    this.updateWorldAnimalAudio(dt, nightFactor, inCabin, inTownSanctuary, sprint);
    const hasVisibleOrChasingMonster =
      this.isBeingDragged ||
      this.activeEncounter !== null ||
      this.roadGiantState.phase !== 'idle' ||
      this.world.monsters.some(
        (m) => m.group.visible || (m.sim.state !== 'idle' && m.sim.state !== 'passing')
      );
    const inBuildingInterior =
      isPointInsideShopInterior(this.body.x, this.body.z) !== null ||
      isPointInsideDeliveryHouseInterior(this.body.x, this.body.z) !== null;
    this.audio.updateNightSuspenseAudio(dt, {
      nightFactor: isNightNow ? nightFactor : 0,
      escalation: isNightNow ? computeNightEscalation(this.hourFloat, this.day) : 0,
      day: this.day,
      completedDeliveriesCount: this.completedDeliveriesCount,
      inCabinSafeZone,
      inCabin,
      inShopInterior: inBuildingInterior,
      inTownSanctuary,
      hasVisibleOrChasingMonster,
    });

    const sinY = Math.sin(this.body.yaw);
    const cosY = Math.cos(this.body.yaw);
    const lanternAnchorX = thirdPersonActive ? this.body.x : this.camera.position.x;
    const lanternAnchorY = thirdPersonActive ? currentEyeY : this.camera.position.y;
    const lanternAnchorZ = thirdPersonActive ? this.body.z : this.camera.position.z;
    // Waist-height lantern PointLight only (no 3D lantern viewmodel mesh)
    this.playerLanternLight.position.set(
      lanternAnchorX - sinY * 0.35 + cosY * 0.22,
      lanternAnchorY - 0.65,
      lanternAnchorZ - cosY * 0.35 - sinY * 0.22
    );
    const activeProfile = getLanternLightProfile(
      this.lanternMode,
      this.lanternOil,
      nextAtmo.lanternWarmth,
      inCabin,
      getLanternDrainMultiplier(this.upgrades),
      this.upgrades.lanternLevel,
      this.settings.language
    );
    const oilRatio = this.lanternOil / this.maxLanternOil;
    const flicker = 0.92 + Math.sin(this.elapsed * 14) * 0.08;
    this.playerLanternLight.distance = activeProfile.radius;
    this.playerLanternLight.intensity = activeProfile.intensity * flicker;
    this.playerLanternLight.color.setHex(
      activeProfile.effectiveState === 'ember' ? 0xff5a22 : 0xff9a3d
    );

    const carryingBox = this.isCarryingBox();
    const heldPotion = this.isHoldingPotion() ? this.equippedPotionId : null;
    const heldEmptyFlask = this.isHoldingEmptyFlask();
    const heldIngredient = this.isHoldingIngredient() ? this.equippedIngredientId : null;
    const heldWateringCan = this.isHoldingWateringCan();
    const wateringPourProgress =
      this.wateringAnimTimer > 0
        ? Math.min(1, Math.max(0, 1 - this.wateringAnimTimer / WATERING_ANIM_DURATION))
        : 0;
    const polaroidDevelopProgress =
      this.polaroidDevelopTimer > 0
        ? Math.min(0.998, Math.max(0.002, 1 - this.polaroidDevelopTimer / POLAROID_DEVELOP_ANIM_DURATION))
        : 0;
    const studyPickupProgress =
      this.studyPickupAnimTimer > 0
        ? Math.min(0.998, Math.max(0.002, 1 - this.studyPickupAnimTimer / STUDY_PICKUP_ANIM_DURATION))
        : 0;

    this.viewmodel.uniforms.uLanternColor.value.copy(this.playerLanternLight.color);
    this.viewmodel.uniforms.uLanternIntensity.value =
      activeProfile.effectiveState === 'off'
        ? 0.08
        : Math.min(2.2, activeProfile.intensity * 0.45) * flicker;
    const cameraFreeForBook =
      !this.polaroidViewfinderActive && this.polaroidEquipPhase === 'stored';
    const heldBookKind: 'none' | 'bestiary' | 'recipe_book' =
      cameraFreeForBook && this.leftHandItem === 'bestiary'
        ? 'bestiary'
        : cameraFreeForBook && this.leftHandItem === 'recipe_book'
        ? 'recipe_book'
        : 'none';
    const activeBookOpenProgress =
      heldBookKind === 'recipe_book'
        ? this.recipeBookOpenProgress
        : heldBookKind === 'bestiary'
        ? this.bestiaryBookOpenProgress
        : 0;
    const activeBookFlipProgress =
      heldBookKind === 'recipe_book'
        ? this.recipeBookFlipProgress
        : heldBookKind === 'bestiary'
        ? this.bestiaryFlipProgress
        : 0;
    const activeBookFlipDirection =
      heldBookKind === 'recipe_book'
        ? this.recipeBookFlipDirection
        : this.bestiaryFlipDirection;

    const polaroidReloadProgress =
      this.polaroidReloadTimer > 0
        ? Math.min(0.998, Math.max(0.002, 1 - this.polaroidReloadTimer / POLAROID_RELOAD_ANIM_DURATION))
        : 0;
    this.viewmodel.update(
      this.elapsed,
      this.body.walkDistance,
      speed,
      this.body.isMounted,
      this.settings.headBobEnabled,
      carryingBox,
      heldPotion,
      heldEmptyFlask,
      heldIngredient,
      heldWateringCan,
      wateringPourProgress,
      this.settings.ps1JitterEnabled,
      this.wearingRaincoat,
      strafe,
      sneezeProgress,
      heldBookKind,
      activeBookOpenProgress,
      activeBookFlipProgress,
      activeBookFlipDirection,
      polaroidDevelopProgress,
      studyPickupProgress,
      this.polaroidEquipPhase === 'raising' || this.polaroidEquipPhase === 'lowering'
        ? this.polaroidRaiseProgress
        : 0,
      this.isHoldingPolaroidFilm(),
      polaroidReloadProgress,
      this.isHoldingWaterBucket(),
      doesHeldBucketHaveWater(this.dragonflyCare),
      this.dragonflyCare.wateringCanWater,
      this.bucketPourAnimTimer > 0
        ? Math.min(1, Math.max(0, 1 - this.bucketPourAnimTimer / 0.7))
        : 0,
      this.wearingMushroomCoat,
      this.coatEquipAnimTimer > 0 ? 1 - this.coatEquipAnimTimer / COAT_EQUIP_ANIM_DURATION : 0,
      this.shouldRenderProtagonistInMainPass() && this.coatEquipAnimTimer <= 0
    );
    if (
      this.bestiaryBookPhase !== 'closed' ||
      this.recipeBookPhase !== 'closed'
    ) {
      this.syncBookPageBounds(true);
    }

    this.world.oilLevelMesh.scale.y = Math.max(0.06, this.cabinOilCharges / MAX_CABIN_OIL_CHARGES);
    this.world.dragonflyOilBarrelGroup.visible = this.carryingPurchasedOilBarrel;

    this.hudEmitTimer += dt;
    const hudInterval = this.isBeingDragged ? 0.05 : 0.14;
    if (this.hudEmitTimer >= hudInterval || (wasPickingUpStudyKit && !pickingUpStudyKit)) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
  }

  public toggleCrouch() {
    if (this.mode !== 'playing' || this.body.isMounted || this.waterZone === 'deep') {
      return;
    }
    this.crouchToggled = !this.crouchToggled;
    this.ctrlHeldToCrouch = false;
    this.ctrlConsumedUntoggle = false;
    this.emitHud();
  }

  private showAnimalStealthHintOnce() {
    if (this.stealthAnimalHintShown) return;
    this.stealthAnimalHintShown = true;
    this.animalStealthHintTimer = 7.0;
    this.animalStealthHintText = this.t(
      'Dica furtiva: para interagir com os animais sem assustá-los, aproxime-se agachado usando [Ctrl].',
      'Stealth tip: to interact with animals without scaring them, approach crouched using [Ctrl].'
    );
    this.notifyProgressChanged(false);
    this.emitHud();
  }

  /**
   * [Sons dos Animais do Mundo] Atualiza vocalizações espaciais de sapos (coachar próximo à água/noite),
   * fauna da floresta, morcegos crepusculares, detecção furtiva e sustos ao correr com Shift.
   */
  private updateWorldAnimalAudio(
    dt: number,
    nightFactor: number,
    inCabin: boolean,
    inTownSanctuary: boolean,
    sprint: boolean
  ) {
    this.sprintStartleCooldown = Math.max(0, this.sprintStartleCooldown - dt);
    this.nightCreatureAudioCooldown = Math.max(0, this.nightCreatureAudioCooldown - dt);

    const outdoors = !inCabin && !inTownSanctuary;
    const isMovingFast =
      sprint && !this.body.isCrouching && Math.hypot(this.body.vx, this.body.vz) > 4.2;

    if (!this.body.isMounted && !inCabin && this.waterZone !== 'deep') {
      const stealthRes = stepFaunaStealthDetection(this.world.critters, {
        playerX: this.body.x,
        playerZ: this.body.z,
        isCrouching: Boolean(this.body.isCrouching),
        isSprinting: isMovingFast,
        isMounted: this.body.isMounted,
      });
      if (stealthRes.nearbyHintSpecies && !this.stealthAnimalHintShown) {
        this.showAnimalStealthHintOnce();
      }
      if (stealthRes.startled.length > 0 && this.sprintStartleCooldown <= 0) {
        this.sprintStartleCooldown = 1.8;
        const first = stealthRes.startled[0];
        let startledRig: (typeof this.world.critters)[number] | undefined;
        for (let ci = 0; ci < this.world.critters.length; ci++) {
          if (this.world.critters[ci].id === first.id) {
            startledRig = this.world.critters[ci];
            break;
          }
        }
        this.audio.playAnimalSound3D(
          first.kind,
          first.interactable.x,
          first.interactable.y,
          first.interactable.z,
          {
            scared: true,
            indoors: inCabin,
            pitchJitter: startledRig?.vocalPitchJitter,
            onPlayedProfile: (profile) => {
              if (startledRig && startledRig.kind === 'frog') {
                triggerFrogVocalSacSync(startledRig, profile);
              }
            },
          }
        );
      }
    }

    // Vocalizações naturais da fauna do mapa: cada espécie só emite som a partir de exemplares reais próximos
    const soundEv = stepForestFaunaSounds(this.world.critters, {
      playerX: this.camera.position.x,
      playerY: this.camera.position.y,
      playerZ: this.camera.position.z,
      fwdX: this._forward.x,
      fwdZ: this._forward.z,
      nightFactor,
      indoors: inCabin,
      dt,
    });
    if (soundEv) {
      let vocalRig: (typeof this.world.critters)[number] | undefined;
      for (let ci = 0; ci < this.world.critters.length; ci++) {
        if (this.world.critters[ci].id === soundEv.id) {
          vocalRig = this.world.critters[ci];
          break;
        }
      }
      this.audio.playAnimalSound3D(soundEv.species, soundEv.x, soundEv.y, soundEv.z, {
        scared: soundEv.scared,
        indoors: inCabin,
        pitchJitter: vocalRig?.vocalPitchJitter,
        onPlayedProfile: (profile) => {
          if (vocalRig && vocalRig.kind === 'frog') {
            triggerFrogVocalSacSync(vocalRig, profile);
          }
        },
      });
    }

    // [Morcegos Noturnos] Susto por corrida e vocalizações espaciais 3D na floresta
    if (!this.body.isMounted && !inCabin && this.waterZone !== 'deep' && isMovingFast) {
      for (const b of this.world.bats) {
        if (!b.group.visible || b.captured || b.cooldown > 0 || b.scaredTimer > 0.8) continue;
        if (Math.hypot(b.x - this.body.x, b.z - this.body.z) <= 8.2) {
          b.scaredTimer = 4.8;
          if (this.sprintStartleCooldown <= 0) {
            this.sprintStartleCooldown = 1.8;
            this.audio.playAnimalSound3D('bat', b.x, b.y, b.z, {
              scared: true,
              indoors: false,
              pitchJitter: b.pitchJitter,
            });
          }
          break;
        }
      }
    }
    if (outdoors) {
      for (const b of this.world.bats) {
        if (!b.group.visible || b.captured || b.cooldown > 0) continue;
        b.soundCooldown -= dt;
        if (b.soundCooldown <= 0) {
          b.soundCooldown = (nightFactor > 0.2 ? 4.8 : 9.2) + Math.random() * 5.0;
          const d = Math.hypot(b.x - this.camera.position.x, b.z - this.camera.position.z);
          if (d <= 34) {
            this.audio.playAnimalSound3D('bat', b.x, b.y, b.z, {
              scared: b.scaredTimer > 0,
              indoors: false,
              pitchJitter: b.pitchJitter,
            });
          }
        }
      }
    }

    // Som espacial discreto de criatura noturna quando houver encontro ativo próximo à noite
    if (
      outdoors &&
      isNightPeriod(this.hourFloat) &&
      nightFactor >= 0.25 &&
      this.activeEncounter &&
      this.nightCreatureAudioCooldown <= 0
    ) {
      const m = this.world.monsters[this.activeEncounter.monsterIdx];
      if (m) {
        const d = Math.hypot(m.sim.x - this.body.x, m.sim.z - this.body.z);
        if (d <= 34) {
          this.nightCreatureAudioCooldown = 9.0 + Math.random() * 6.5;
          this.audio.playAnimalSound3D('night_creature', m.sim.x, groundHeightAt(m.sim.x, m.sim.z) + 1.2, m.sim.z, {
            indoors: false,
          });
        }
      }
    }
  }

  private updateWeather(dt: number, isNight: boolean, outdoors: boolean) {
    const seasonState = evaluateSeasonState(this.day, this.hourFloat);
    const res = stepWeatherDirector(
      this.weatherState,
      {
        isNight,
        isMounted: this.body.isMounted,
        season: seasonState.season,
        seasonState,
      },
      dt
    );

    if (res.transitionedTo && isNight && this.body.isMounted && res.transitionedTo === 'heavy_rain') {
      this.showToast(
        this.t(
          'Chuva forte e relâmpagos se aproximam na escuridão!',
          'Heavy rain and lightning are closing in through the dark!'
        )
      );
    }

    this.raincoatReminderCooldown = Math.max(0, this.raincoatReminderCooldown - dt);
    const raincoatCheck = computeRaincoatReminderMessage({
      rainIntensity: this.weatherState.rainIntensity,
      inCabin: !outdoors,
      wearingRaincoat: this.wearingRaincoat || this.wearingMushroomCoat || this.coldImmunityTimer > 0,
      hasRaincoat: this.hasRaincoat,
      isTouchControl: this.getActiveControlMode() === 'touch',
      cooldownRemaining: this.raincoatReminderCooldown,
      season: seasonState.season,
      lang: this.settings.language,
    });
    if (raincoatCheck.resetCooldown) {
      this.raincoatReminderCooldown = 0;
    } else if (raincoatCheck.message) {
      this.raincoatReminderCooldown = 38;
      this.showToast(raincoatCheck.message);
    }

    for (const ev of res.lightningEvents) {
      const relAngle =
        Math.random() < 0.78
          ? (Math.random() - 0.5) * 1.9
          : (Math.random() - 0.5) * Math.PI * 2;
      const worldAngle = this.body.yaw + relAngle;
      const dirX = -Math.sin(worldAngle);
      const dirZ = -Math.cos(worldAngle);
      const pan = Math.max(-1, Math.min(1, -Math.sin(relAngle)));

      const boltDist = Math.min(ev.distance, Math.max(16, this.camera.far * 0.85));
      const boltX = this.body.x + dirX * boltDist;
      const boltZ = this.body.z + dirZ * boltDist;
      const groundY = floorHeightAt(boltX, boltZ);
      const bottomY = Math.max(groundY + (ev.kind === 'near' ? 2.5 : 4.5), this.body.y - 4);
      const topY = Math.max(bottomY + 34, this.body.y + (ev.kind === 'near' ? 42 : 58));

      const vertCount = writeLightningBoltSegments(
        this.boltPositions,
        this.maxBoltSegments,
        boltX,
        boltZ,
        bottomY,
        topY,
        ev.kind
      );
      this.boltGeo.setDrawRange(0, vertCount);
      this.boltGeo.attributes.position.needsUpdate = true;

      this.lightningKind = ev.kind;
      this.lightningDuration = ev.kind === 'near' ? 0.52 : 0.42;
      this.lightningTimer = 0.0001;
      this.lightningPeak = ev.peakIntensity;
      this.lightningDir.set(dirX, 0.55, dirZ).normalize();
      this.boltMat.color.setHex(ev.kind === 'near' ? 0xeaf6ff : 0x9cbcff);
      this.boltLines.visible = true;

      const strikeY = (bottomY + topY) * 0.5;
      this.audio.playLightningStrike3D(ev.kind, boltX, strikeY, boltZ, outdoors);

      this.pendingThunder.push({
        delay: ev.thunderDelay,
        kind: ev.kind,
        pan,
        x: boltX,
        y: strikeY,
        z: boltZ,
      });

      if (ev.kind === 'near') {
        this.trauma = Math.min(1, this.trauma + 0.24);
        if (this.body.isMounted) {
          this.body.vx += (Math.random() - 0.5) * 2.2;
          this.body.vz += (Math.random() - 0.5) * 2.2;
        }
      }
    }

    // Update active lightning flash curve
    if (this.lightningTimer > 0) {
      this.lightningTimer += dt;
      if (this.lightningTimer >= this.lightningDuration) {
        this.lightningTimer = 0;
        this.activeLightningFlash = 0;
        this.boltLines.visible = false;
      } else {
        this.activeLightningFlash = computeLightningFlashEnvelope(
          this.lightningTimer,
          this.lightningDuration,
          this.lightningPeak
        );
        this.boltMat.opacity = Math.min(
          1,
          this.activeLightningFlash * (this.lightningKind === 'near' ? 1.1 : 0.72)
        );
      }
    } else {
      this.activeLightningFlash = 0;
      this.boltLines.visible = false;
    }

    // Deliver delayed 3D thunderclaps at exact strike coordinates
    if (this.pendingThunder.length > 0) {
      for (let i = this.pendingThunder.length - 1; i >= 0; i--) {
        const t = this.pendingThunder[i];
        t.delay -= dt;
        if (t.delay <= 0) {
          this.audio.playThunder3D(t.kind, t.x, t.y, t.z, outdoors);
          this.pendingThunder.splice(i, 1);
        }
      }
    }

    // Update rain audio (silenced completely during winter snow)
    const activeRainAudio =
      seasonState.season === 'winter' ? 0 : this.weatherState.rainIntensity;
    this.audio.updateRainAudio(activeRainAudio, outdoors, true);

    const wrap = (val: number, min: number, span: number) => {
      const m = ((val - min) % span + span) % span;
      return min + m;
    };
    const camX = this.camera.position.x;
    const camY = this.camera.position.y;
    const camZ = this.camera.position.z;

    // Update pooled 3D snow particles during winter snowfall/blizzards
    const s = this.weatherState.snowIntensity ?? 0;
    if (s <= 0.02) {
      this.snowPoints.visible = false;
    } else {
      this.snowPoints.visible = true;
      const activeFlakes = Math.max(36, Math.round(s * this.snowCount));
      this.snowGeo.setDrawRange(0, activeFlakes);
      this.snowMat.opacity = 0.48 + s * 0.44;
      this.snowMat.size = 0.18 + s * 0.08;
      const halfSnowXZ = 17;
      const spanSnowXZ = 34;
      const halfSnowY = 11;
      const spanSnowY = 22;
      const snowWindX = (0.45 + s * 2.1) * Math.sin(this.elapsed * 0.25);
      const snowWindZ = 0.35 + s * 1.8;
      const snowFallY = -(1.45 + s * 1.85);
      for (let i = 0; i < activeFlakes; i++) {
        const idx = i * 3;
        const sp = this.snowSpeedScale[i];
        const wx = wrap(
          this.snowWorldPos[idx] + (snowWindX * sp + Math.sin(this.elapsed * 1.4 + i) * 0.35) * dt,
          camX - halfSnowXZ,
          spanSnowXZ
        );
        const wy = wrap(this.snowWorldPos[idx + 1] + snowFallY * sp * dt, camY - halfSnowY, spanSnowY);
        const wz = wrap(
          this.snowWorldPos[idx + 2] + (snowWindZ * sp + Math.cos(this.elapsed * 1.1 + i) * 0.35) * dt,
          camZ - halfSnowXZ,
          spanSnowXZ
        );
        this.snowWorldPos[idx] = wx;
        this.snowWorldPos[idx + 1] = wy;
        this.snowWorldPos[idx + 2] = wz;
        const insideCabinRoof = Math.abs(wx) < 3.85 && Math.abs(wz) < 3.85 && wy < 5.6;
        this.snowFlakePositions[idx] = wx;
        this.snowFlakePositions[idx + 1] = insideCabinRoof ? camY - 999 : wy;
        this.snowFlakePositions[idx + 2] = wz;
      }
      this.snowGeo.attributes.position.needsUpdate = true;
    }

    // Update pooled 3D rain streaks around the camera (never active in winter)
    const r = seasonState.season === 'winter' ? 0 : this.weatherState.rainIntensity;
    if (r <= 0.02) {
      this.rainLines.visible = false;
      return;
    }

    this.rainLines.visible = true;
    const activeDrops = Math.max(24, Math.round(r * this.rainCount));
    this.rainGeo.setDrawRange(0, activeDrops * 2);

    this.rainMat.opacity = 0.22 + r * 0.46;
    this._flashColor.setHex(0x8fa9cf);
    this.rainMat.color.copy(this._flashColor);
    if (this.activeLightningFlash > 0.02) {
      this.rainMat.color.lerp(
        this._flashColor.setHex(0xebf6ff),
        Math.min(0.85, this.activeLightningFlash * 0.9)
      );
    }

    const halfXZ = 18;
    const spanXZ = 36;
    const halfY = 12;
    const spanY = 24;

    const windX = (0.8 + r * 2.8) * Math.sin(this.elapsed * 0.15 + 0.6);
    const windZ = 1.2 + r * 3.4;
    const baseFallY = -(16 + r * 12);
    const streakTime = 0.036 + r * 0.018;

    for (let i = 0; i < activeDrops; i++) {
      const idx = i * 3;
      const sp = this.rainDropSpeedScale[i];
      const vy = baseFallY * sp;
      const vx = windX * sp;
      const vz = windZ * sp;

      let wx = wrap(this.rainDropWorldPos[idx] + vx * dt, camX - halfXZ, spanXZ);
      let wy = wrap(this.rainDropWorldPos[idx + 1] + vy * dt, camY - halfY, spanY);
      let wz = wrap(this.rainDropWorldPos[idx + 2] + vz * dt, camZ - halfXZ, spanXZ);

      this.rainDropWorldPos[idx] = wx;
      this.rainDropWorldPos[idx + 1] = wy;
      this.rainDropWorldPos[idx + 2] = wz;

      const lineBase = i * 6;
      const insideCabinRoof = Math.abs(wx) < 3.85 && Math.abs(wz) < 3.85 && wy < 5.6;
      if (insideCabinRoof) {
        this.rainLinePositions[lineBase] = wx;
        this.rainLinePositions[lineBase + 1] = wy;
        this.rainLinePositions[lineBase + 2] = wz;
        this.rainLinePositions[lineBase + 3] = wx;
        this.rainLinePositions[lineBase + 4] = wy;
        this.rainLinePositions[lineBase + 5] = wz;
      } else {
        const sdx = (vx - this.body.vx * 0.22) * streakTime;
        const sdy = (vy - this.body.vy * 0.15) * streakTime;
        const sdz = (vz - this.body.vz * 0.22) * streakTime;
        this.rainLinePositions[lineBase] = wx;
        this.rainLinePositions[lineBase + 1] = wy;
        this.rainLinePositions[lineBase + 2] = wz;
        this.rainLinePositions[lineBase + 3] = wx + sdx;
        this.rainLinePositions[lineBase + 4] = wy + sdy;
        this.rainLinePositions[lineBase + 5] = wz + sdz;
      }
    }
    this.rainGeo.attributes.position.needsUpdate = true;
  }

  private setDragonflyInteractablePos(x: number, y: number, z: number) {
    const info = this.world.interactables.find((it) => it.id === 'dragonfly');
    if (info) {
      info.x = x;
      info.y = y;
      info.z = z;
    }
  }

  private setGiantFrogInteractablePos(x: number, y: number, z: number) {
    const info = this.world.interactables.find((it) => it.id === 'giant_frog');
    if (info) {
      info.x = x;
      info.y = y;
      info.z = z;
    }
  }

  private syncMountedGiantFrogTransform() {
    this.world.giantFrog.group.visible = true;
    this.world.giantFrog.group.position.set(
      this.body.x,
      this.body.y + GIANT_FROG_MOUNT_Y_OFFSET,
      this.body.z
    );
    this.world.giantFrog.group.rotation.order = 'YXZ';
    this.world.giantFrog.group.rotation.set(0, this.body.yaw + Math.PI, 0);
    this.giantFrogParkBaseY = this.world.giantFrog.group.position.y;
  }

  private syncMountedDragonflyTransform(dt = 0, strafe = 0, yawDelta = 0) {
    const targetBank = THREE.MathUtils.clamp(strafe * 0.11 - yawDelta * 2.4, -0.14, 0.14);
    if (dt > 0) {
      const alpha = 1 - Math.exp(-8.5 * Math.min(dt, 0.05));
      this.dragonflyBankAngle += (targetBank - this.dragonflyBankAngle) * alpha;
    } else {
      this.dragonflyBankAngle = targetBank;
    }
    const groundAtDf = floorHeightAt(this.body.x, this.body.z);
    const waterAtDf = waterSurfaceHeightAt(this.body.x, this.body.z);
    const overLakeWaterForDf =
      waterAtDf > groundAtDf - 0.05 && sampleLakeStateAt(this.body.x, this.body.z).inLake;
    const pose = computeMountedDragonflyPose(
      this.body,
      this.elapsed,
      this.dragonflyBankAngle,
      overLakeWaterForDf
    );
    this.world.dragonflyGroup.visible = true;
    this.world.dragonflyGroup.scale.setScalar(pose.scale);
    this.world.dragonflyGroup.position.set(pose.x, pose.y, pose.z);
    this.world.dragonflyGroup.rotation.order = 'YXZ';
    this.world.dragonflyGroup.rotation.set(pose.rotX, pose.rotY, pose.rotZ);
    this.world.dragonflyParcelGroup.visible = this.isCarryingBox();
    this.world.dragonflyRearRackGroup.visible = getDragonflyCargoLevel(this.upgrades) >= 1;
    this.world.dragonflyGroup.updateMatrixWorld(true);
  }

  private updateMountedReins() {
    if (!this.body.isMounted) {
      this.world.dragonflyReinsGroup.visible = false;
      return;
    }
    const isFrog = this.activeMountKind === 'giant_frog';
    if (isFrog) {
      this.world.giantFrog.group.updateMatrixWorld(true);
    } else {
      this.world.dragonflyGroup.updateMatrixWorld(true);
    }
    const attachReinsToHands =
      this.isThirdPersonCameraActive() && this.protagonist.group.visible;
    if (attachReinsToHands) {
      this.protagonist.group.updateMatrixWorld(true);
    }

    // Continuous low-poly rope reins locked to both mount harness rings and protagonist mitten palms
    this.world.dragonflyReinsGroup.visible = true;
    const upAxis = this._reinUpAxis;
    const camRight = this._reinCamRight
      .set(1, 0, 0)
      .applyQuaternion(this.camera.quaternion)
      .normalize();

    const updateReinChain = (
      anchor: THREE.Object3D,
      segments: THREE.Mesh[],
      side: -1 | 1
    ) => {
      anchor.getWorldPosition(this._reinStartPt);
      const steerPull = Math.max(-0.04, Math.min(0.04, this.dragonflyBankAngle * side * 0.28));
      if (attachReinsToHands) {
        const forearm =
          side === -1 ? this.protagonist.forearmLPivot : this.protagonist.forearmRPivot;
        this._reinEndPt.set(side * 0.004, -0.148, -0.012);
        forearm.localToWorld(this._reinEndPt);
      } else {
        this._reinEndPt
          .set(side * 0.19, -0.25 - steerPull * 0.4, -0.18 + steerPull)
          .applyMatrix4(this.camera.matrixWorld);
      }

      const spanLen = this._reinStartPt.distanceTo(this._reinEndPt);
      const baseSag = isFrog ? 0.032 : 0.042;
      const sagAmp = Math.max(0.012, Math.min(baseSag, spanLen * 0.08) - steerPull * 0.35);
      const wingFlutter = isFrog
        ? 0
        : Math.sin(this.elapsed * 38 + side * 0.7) * 0.007 * (1 - this.dragonflyGroundRunBlend);
      const turnSway = isFrog ? 0 : -this.dragonflyBankAngle * 0.18;
      const segCount = segments.length;

      this._reinPrevPt.copy(this._reinStartPt);
      for (let i = 0; i < segCount; i++) {
        const t = (i + 1) / segCount;
        this._reinCurrPt.lerpVectors(this._reinStartPt, this._reinEndPt, t);
        const arc = Math.sin(t * Math.PI);
        this._reinCurrPt.y += (-sagAmp + wingFlutter) * arc;
        this._reinCurrPt.addScaledVector(camRight, turnSway * arc);

        this._reinDiff.subVectors(this._reinCurrPt, this._reinPrevPt);
        const len = Math.max(0.001, this._reinDiff.length());
        const seg = segments[i];
        seg.position.copy(this._reinPrevPt).addScaledVector(this._reinDiff, 0.5);
        seg.scale.set(1, len + 0.025, 1);
        seg.quaternion.setFromUnitVectors(upAxis, this._reinDiff.divideScalar(len));

        this._reinPrevPt.copy(this._reinCurrPt);
      }
    };

    const anchorL = isFrog ? this.world.giantFrog.reinAnchorL : this.world.dragonflyReinAnchorL;
    const anchorR = isFrog ? this.world.giantFrog.reinAnchorR : this.world.dragonflyReinAnchorR;
    updateReinChain(anchorL, this.world.dragonflyReinSegmentsL, -1);
    updateReinChain(anchorR, this.world.dragonflyReinSegmentsR, 1);
  }

  private dismountDragonfly(reason?: string) {
    const resolved = resolveHorizontalCollision(
      this.body.x,
      this.body.y,
      this.body.z,
      PLAYER_RADIUS,
      this.colliders
    );
    this.body.x = resolved.x;
    this.body.z = resolved.z;

    const wasMountKind = this.activeMountKind;
    const groundY = floorHeightAt(this.body.x, this.body.z);
    this.body.isMounted = false;
    this.activeMountKind = 'none';
    this.body.y = groundY;
    this.body.vy = 0;
    this.body.grounded = true;
    this.dragonflyBankAngle = 0;
    this.world.dragonflyParcelGroup.visible = false;
    this.world.dragonflyRearRackGroup.visible = getDragonflyCargoLevel(this.upgrades) >= 1;
    this.world.dragonflyReinsGroup.visible = false;

    if (wasMountKind === 'giant_frog') {
      const sinY = Math.sin(this.body.yaw);
      const cosY = Math.cos(this.body.yaw);
      const parked = resolveHorizontalCollision(
        this.body.x + sinY * 2.6,
        groundY,
        this.body.z + cosY * 2.6,
        0.9,
        this.colliders
      );
      const parkedY = floorHeightAt(parked.x, parked.z) + GIANT_FROG_GROUND_REST_HEIGHT;
      this.giantFrogParkBaseY = parkedY;
      this.world.giantFrog.group.position.set(parked.x, parkedY, parked.z);
      this.world.giantFrog.group.rotation.set(0, this.body.yaw + Math.PI, 0);
      this.setGiantFrogInteractablePos(parked.x, parkedY + 0.85, parked.z);
      this.audio.playDragonflyLand();
      if (reason) {
        this.showToast(reason);
      }
      this.emitHud();
      return;
    }

    this.world.dragonflyGroup.visible = true;
    this.world.dragonflyGroup.scale.setScalar(1);
    this.world.dragonflyGroup.rotation.order = 'YXZ';

    if (Math.hypot(this.body.x - PIER_CENTER.x, this.body.z - PIER_CENTER.z) < 8) {
      this.dragonflyParkBaseY = this.world.dragonflyRestPos.y;
      this.world.dragonflyGroup.position.copy(this.world.dragonflyRestPos);
      this.world.dragonflyGroup.rotation.set(0, 0, 0);
      this.setDragonflyInteractablePos(
        this.world.dragonflyRestPos.x,
        this.world.dragonflyRestPos.y,
        this.world.dragonflyRestPos.z
      );
    } else {
      // Park dragonfly right beside the player, resolved safely outside buildings and tree trunks
      const sinY = Math.sin(this.body.yaw);
      const cosY = Math.cos(this.body.yaw);
      const parked = resolveHorizontalCollision(
        this.body.x + sinY * 3.0,
        groundY,
        this.body.z + cosY * 3.0,
        1.0,
        this.colliders
      );
      const parkYaw = this.body.yaw + Math.PI;
      const cYaw = Math.cos(parkYaw);
      const sYaw = Math.sin(parkYaw);
      const sampleSurface = (wx: number, wz: number) =>
        Math.max(floorHeightAt(wx, wz), this.world.sampleTerrainSurfaceY(wx, wz));
      const footprintHeights: number[] = [sampleSurface(parked.x, parked.z)];
      for (const lx of [-0.68, 0.68]) {
        for (const lz of [-0.36, 0.36]) {
          const wx = parked.x + lx * cYaw + lz * sYaw;
          const wz = parked.z - lx * sYaw + lz * cYaw;
          footprintHeights.push(sampleSurface(wx, wz));
        }
      }
      const parkedY = computeDragonflyParkedGroundY(footprintHeights);
      this.dragonflyParkBaseY = parkedY;
      this.world.dragonflyGroup.position.set(parked.x, parkedY, parked.z);
      this.world.dragonflyGroup.rotation.set(0, parkYaw, 0);
      this.setDragonflyInteractablePos(parked.x, parkedY, parked.z);
    }
    this.audio.playDragonflyLand();
    if (reason) {
      this.showToast(reason);
    }
    this.emitHud();
  }

  private stealOneBagItem(): string | null {
    const lang = this.settings.language;
    if (this.oilFlasks > 0) {
      this.oilFlasks -= 1;
      return this.t('1 Frasco de Óleo', '1 Oil Flask');
    }
    const keys = Object.keys(this.ingredients) as IngredientId[];
    for (const k of keys) {
      if (this.ingredients[k] > 0) {
        this.ingredients[k] -= 1;
        return getIngredientName(k, lang, INGREDIENT_NAMES[k]);
      }
    }
    return null;
  }

  private restoreStolenParcelSafe(toast?: string) {
    if (!this.thiefStolenTownId && !this.stolenParcel) return;
    if (this.stolenParcel) {
      const slot = this.getHandParcel() ? ('rack' as const) : ('hand' as const);
      this.carriedParcels = [...this.carriedParcels, { ...this.stolenParcel, slot }];
      this.stolenParcel = null;
      this.thiefStolenTownId = null;
      if (slot === 'hand') {
        this.leftHandItem = 'parcel_box';
        this.equippedPotionId = null;
        this.equippedIngredientId = null;
      }
      this.syncActiveParcelVisual();
    } else {
      this.thiefStolenTownId = null;
    }
    if (toast) {
      this.showToast(toast);
    }
  }

  private completeThiefParcelRecovery(m: (typeof this.world.monsters)[number]) {
    if (this.thiefStolenTownId) {
      this.restoreStolenParcelSafe(
        this.t(
          'Encomenda recuperada intacta em mãos [4]!',
          'Parcel recovered intact in your hands [4]!'
        )
      );
    } else {
      this.showToast(this.t('Ladrão interceptado!', 'Thief intercepted!'));
    }
    this.audio.playItemCollect('parcel');
    m.sim.state = 'idle';
    m.sim.fleeGraceTimer = 0;
    m.group.visible = false;
    m.group.scale.setScalar(1);
    if (this.activeEncounter) {
      this.activeEncounter.slot.resolved = true;
      this.activeEncounter = null;
    }
    this.emitHud();
  }

  private updateNightMonsters(
    dt: number,
    speed: number,
    lookDelta: number,
    inSanctuary: boolean,
    lanternState: 'strong' | 'low' | 'off' | 'ember',
    struggleInput = false
  ) {
    const isNightDanger = isDragonflyFlightWindow(this.hourFloat);
    const diff = DIFFICULTY_PROFILES[this.settings.difficulty];
    const escalation = computeNightEscalation(this.hourFloat, this.day);
    const deliveryNumber = this.completedDeliveriesCount + 1;
    const speedMult = getMonsterSpeedMultiplier(
      escalation,
      deliveryNumber,
      diff.monsterSpeedMult
    );
    const reactionMult = getReactionTimeMultiplier(
      deliveryNumber,
      diff.monsterReactionMult
    );
    const forwardX = -Math.sin(this.body.yaw);
    const forwardZ = -Math.cos(this.body.yaw);

    const nearCabinZone = isPointInCabinSafeZone(this.body.x, this.body.z);
    const inTownZone = TOWN_METADATA.some(
      (t) => Math.hypot(this.body.x - t.center.x, this.body.z - t.center.z) < 35.0
    );

    if (nearCabinZone) {
      this.traversalLeg = 'cabin';
    } else if (inTownZone) {
      this.traversalLeg = 'town';
    } else if (isNightDanger && (this.traversalLeg === 'cabin' || this.traversalLeg === 'town')) {
      const nextDirection = this.traversalLeg === 'cabin' ? 'outbound' : 'inbound';
      this.traversalLeg = nextDirection;
      this.encounterPlan = generateRouteEncounterPlan(
        deliveryNumber,
        Math.random,
        diff.monsterEncounterAggro,
        { day: this.day, direction: nextDirection, tutorialCompleted: this.tutorialCompleted }
      );
      this.offRoadEncounterPlan = generateOffRoadEncounterPlan(
        deliveryNumber,
        Math.random,
        diff.monsterEncounterAggro,
        { day: this.day, direction: nextDirection, tutorialCompleted: this.tutorialCompleted }
      );
      this.offRoadTravelDist = 0;
      this._monsterTrackPos.x = this.body.x;
      this._monsterTrackPos.z = this.body.z;
      this.hasMonsterTrackPos = true;
      if (this.activeEncounter) {
        const oldM = this.world.monsters[this.activeEncounter.monsterIdx];
        if (oldM) {
          oldM.group.visible = false;
          oldM.group.scale.setScalar(1);
        }
        this.activeEncounter = null;
      }
    }

    const onSafeShortcut = this.isOnSafeShortcut();
    if (!isNightDanger || inSanctuary || onSafeShortcut) {
      this.isBeingDragged = false;
      this.activeDragStruggle = 0;
      this.activeDragMonsterName = null;
      this.dragIntensity = Math.max(0, this.dragIntensity - dt * 2.5);
      this.hasMonsterTrackPos = false;
      if (this.thiefStolenTownId) {
        this.restoreStolenParcelSafe(
          this.t(
            'Encomenda recuperada ao alcançar segurança!',
            'Parcel recovered upon reaching safety!'
          )
        );
      }
      if (isNightDanger && inSanctuary && !onSafeShortcut && this.activeEncounter) {
        const activeM = this.world.monsters[this.activeEncounter.monsterIdx];
        if (activeM) {
          this.world.monsters.forEach((other, idx) => {
            if (idx !== this.activeEncounter?.monsterIdx) {
              other.group.visible = false;
            }
          });
          activeM.phase += dt;
          activeM.group.visible = true;
          const evRetreat = stepMonsterAI(
            activeM.sim,
            {
              x: this.body.x,
              z: this.body.z,
              forwardX,
              forwardZ,
              speed,
              lookDelta,
              lanternState,
              isMounted: this.body.isMounted,
              inCabin: true,
              speedMult,
              reactionMult,
              damageMult: diff.monsterDamageMult,
              struggleInput: false,
              hasParcelBox: false,
              recoverParcelInput: false,
              playerAltitude: Math.max(0, this.body.y - floorHeightAt(this.body.x, this.body.z)),
              crouching: Boolean(
                this.body.isCrouching && !this.body.isMounted && this.waterZone !== 'deep'
              ),
              breathRevelationSeen: this.hasSeenNarrative('breath_revelation'),
            },
            dt
          );
          const playerEyeY =
            this.body.y + (this.body.isMounted ? PLAYER_MOUNT_EYE_HEIGHT : PLAYER_EYE_HEIGHT);
          animateNightMonsterVisual(
            activeM,
            floorHeightAt(activeM.sim.x, activeM.sim.z),
            this.body.x,
            playerEyeY,
            this.body.z,
            this.elapsed
          );
          if (evRetreat.retreatedSafeZone) {
            this.audio.playUncannyRustle();
            this.activeEncounter.slot.resolved = true;
            if (nearCabinZone) {
              this.showToast(
                this.t(
                  'Você entrou na área segura da cabana — a criatura recuou para a floresta!',
                  'You entered the cabin safe zone — the creature retreated into the woods!'
                )
              );
            } else {
              this.showToast(
                this.t(
                  'Você entrou na zona iluminada da cidade — a criatura recuou!',
                  'You entered the lit town sanctuary — the creature backed off!'
                )
              );
            }
          }
          const retreatDist = Math.hypot(activeM.sim.x - this.body.x, activeM.sim.z - this.body.z);
          if (activeM.sim.state === 'passing' || retreatDist > 36) {
            activeM.group.visible = false;
            activeM.group.scale.setScalar(1);
            this.activeEncounter.slot.resolved = true;
            this.activeEncounter = null;
          }
          return;
        }
      }
      if (this.activeEncounter) {
        const activeM = this.world.monsters[this.activeEncounter.monsterIdx];
        if (activeM) {
          activeM.group.visible = false;
          activeM.group.scale.setScalar(1);
        }
        this.activeEncounter.slot.resolved = true;
        this.activeEncounter = null;
      }
      for (const m of this.world.monsters) {
        m.group.visible = false;
      }
      return;
    }

    const stepDist = this.hasMonsterTrackPos
      ? Math.min(
          18,
          Math.hypot(this.body.x - this._monsterTrackPos.x, this.body.z - this._monsterTrackPos.z)
        )
      : 0;
    this._monsterTrackPos.x = this.body.x;
    this._monsterTrackPos.z = this.body.z;
    this.hasMonsterTrackPos = true;

    const hostilesUnlocked = areHostileMonstersUnlocked(deliveryNumber, {
      day: this.day,
      tutorialCompleted: this.tutorialCompleted,
    });

    if (!this.activeEncounter) {
      const zoneMode = getEncounterZoneMode(this.body.x, this.body.z);
      if (zoneMode === 'off_road') {
        this.offRoadTravelDist += stepDist + dt * 0.9;
        const candidate = this.offRoadEncounterPlan.find(
          (s) => !s.triggered && !s.resolved && this.offRoadTravelDist >= s.triggerTravelDist
        );
        if (candidate) {
          let chosenArchetype =
            candidate.archetype === 'magpie_fairy' && this.body.isMounted
              ? 'parcel_thief'
              : candidate.archetype;
          if (
            chosenArchetype === 'spore_crawler' ||
            chosenArchetype === 'drowned_reflection' ||
            chosenArchetype === 'vine_hanged'
          ) {
            chosenArchetype = ROUTE_EXCLUSIVE_MONSTER[getNearestTownSector(this.body.x, this.body.z)];
          }
          if (chosenArchetype === 'jumpscare_stalker' && (deliveryNumber < 3 || this.day <= 2)) {
            chosenArchetype = 'shadow_puller';
          }
          if (!hostilesUnlocked && isHostileArchetype(chosenArchetype)) {
            chosenArchetype = 'distant_silhouette';
          }
          const monsterIdx = this.world.monsters.findIndex((m) => m.sim.archetype === chosenArchetype);
          if (monsterIdx >= 0) {
            const m = this.world.monsters[monsterIdx];
            const horizSpeed = Math.hypot(this.body.vx, this.body.vz);
            const moveDirX = horizSpeed > 0.6 ? this.body.vx / horizSpeed : forwardX;
            const moveDirZ = horizSpeed > 0.6 ? this.body.vz / horizSpeed : forwardZ;

            const sideSign = Math.random() > 0.5 ? 1 : -1;
            let forwardDist = 17;
            let lateralOffset = 2.0 * sideSign;
            if (chosenArchetype === 'distant_silhouette') {
              forwardDist = 25;
              lateralOffset = 4.6 * sideSign;
            } else if (chosenArchetype === 'peeking_gnome') {
              forwardDist = 18;
              lateralOffset = 4.4 * sideSign;
            } else if (chosenArchetype === 'tall_big_eyes') {
              forwardDist = 21;
              lateralOffset = 9.0 * sideSign;
            } else if (chosenArchetype === 'smooth_watcher') {
              forwardDist = 17;
              lateralOffset = 3.8 * sideSign;
            } else if (chosenArchetype === 'spore_crawler') {
              forwardDist = 16;
              lateralOffset = 2.2 * sideSign;
            } else if (chosenArchetype === 'parcel_thief') {
              forwardDist = 16;
              lateralOffset = 2.0 * sideSign;
            } else if (chosenArchetype === 'jumpscare_stalker') {
              forwardDist = 18;
              lateralOffset = 2.5 * sideSign;
            } else if (chosenArchetype === 'vine_hanged') {
              forwardDist = 16;
              lateralOffset = 1.4 * sideSign;
            }

            const rawSpawn = computeForwardMonsterSpawn({
              playerX: this.body.x,
              playerZ: this.body.z,
              moveDirX,
              moveDirZ,
              forwardDist,
              lateralOffset,
              archetype: chosenArchetype,
            });
            const { x: spawnX, z: spawnZ } = clampOffRoadMonsterSpawn(
              rawSpawn.x,
              rawSpawn.z,
              this.body.x,
              this.body.z
            );

            m.sim.homeX = spawnX;
            m.sim.homeZ = spawnZ;
            m.sim.x = spawnX;
            m.sim.z = spawnZ;
            m.sim.yaw = Math.atan2(this.body.x - spawnX, this.body.z - spawnZ);
            m.sim.state = 'idle';
            m.sim.timer = 0;
            m.sim.cooldown = 0;
            m.sim.stillTimer = 0;
            m.sim.stealProgress = 0;
            m.sim.chargeVx = 0;
            m.sim.chargeVz = 0;
            m.sim.stareTimer = 0;
            m.sim.headTilt = 0;
            m.sim.pullTimer = 0;
            m.sim.struggleProgress = 0;
            m.sim.reactionGraceTimer = 0;
            m.sim.fleeGraceTimer = 0;
            m.sim.activeTimer = 0;
            m.sim.dissolveTimer = 0;
            m.sim.hangHeight = chosenArchetype === 'vine_hanged' ? 3.8 : 0;
            m.group.scale.setScalar(1);
            m.group.visible = true;

            candidate.triggered = true;
            this.activeEncounter = {
              slot: candidate,
              monsterIdx,
              timeActive: 0,
            };
          }
        }
      } else {
        const routePos = getPlayerRouteProgress(this.body.x, this.body.z);
        if (routePos) {
          const slots = this.encounterPlan[routePos.townId];
          const candidate = slots.find(
            (s) => !s.triggered && !s.resolved && Math.abs(routePos.progress - s.triggerProgress) < 0.032
          );
          if (candidate) {
            let chosenArchetype =
              candidate.archetype === 'magpie_fairy' && this.body.isMounted
                ? 'parcel_thief'
                : candidate.archetype;
            if (chosenArchetype === 'jumpscare_stalker' && (deliveryNumber < 3 || this.day <= 2)) {
              chosenArchetype = 'shadow_puller';
            }
            if (!hostilesUnlocked && isHostileArchetype(chosenArchetype)) {
              chosenArchetype = 'distant_silhouette';
            }
            const monsterIdx = this.world.monsters.findIndex((m) => m.sim.archetype === chosenArchetype);
            if (monsterIdx >= 0) {
              const m = this.world.monsters[monsterIdx];
              const horizSpeed = Math.hypot(this.body.vx, this.body.vz);
              const moveDirX = horizSpeed > 0.6 ? this.body.vx / horizSpeed : forwardX;
              const moveDirZ = horizSpeed > 0.6 ? this.body.vz / horizSpeed : forwardZ;

              const tOffset =
                chosenArchetype === 'distant_silhouette'
                  ? 0.055
                  : chosenArchetype === 'tall_big_eyes'
                  ? 0.036
                  : 0.028;
              const ptPlus = sampleRoutePoint(routePos.townId, Math.min(0.95, routePos.progress + tOffset));
              const ptMinus = sampleRoutePoint(routePos.townId, Math.max(0.05, routePos.progress - tOffset));
              const dotPlus =
                (ptPlus.x - this.body.x) * moveDirX + (ptPlus.z - this.body.z) * moveDirZ;
              const dotMinus =
                (ptMinus.x - this.body.x) * moveDirX + (ptMinus.z - this.body.z) * moveDirZ;
              const aheadRoutePt =
                dotPlus >= dotMinus && dotPlus > 8
                  ? ptPlus
                  : dotMinus > 8
                  ? ptMinus
                  : undefined;

              const sideSign = Math.random() > 0.5 ? 1 : -1;
              let forwardDist = 16;
              let lateralOffset = 1.6 * sideSign;
              if (chosenArchetype === 'distant_silhouette') {
                forwardDist = 24;
                lateralOffset = 4.2 * sideSign;
              } else if (chosenArchetype === 'peeking_gnome') {
                forwardDist = 17;
                lateralOffset = 4.2 * sideSign;
              } else if (chosenArchetype === 'tall_big_eyes') {
                forwardDist = 20;
                lateralOffset = 9.5 * sideSign;
              } else if (chosenArchetype === 'smooth_watcher') {
                forwardDist = 16;
                lateralOffset = 3.6 * sideSign;
              } else if (chosenArchetype === 'spore_crawler') {
                forwardDist = 15;
                lateralOffset = 2.0 * sideSign;
              } else if (chosenArchetype === 'parcel_thief') {
                forwardDist = 16;
                lateralOffset = 1.8 * sideSign;
              } else if (chosenArchetype === 'jumpscare_stalker') {
                forwardDist = 18;
                lateralOffset = 2.4 * sideSign;
              } else if (chosenArchetype === 'vine_hanged') {
                forwardDist = 15;
                lateralOffset = 1.1 * sideSign;
              }

              let { x: spawnX, z: spawnZ } = computeForwardMonsterSpawn({
                playerX: this.body.x,
                playerZ: this.body.z,
                moveDirX,
                moveDirZ,
                forwardDist,
                lateralOffset,
                routePointAhead: aheadRoutePt,
              });

              m.sim.homeX = spawnX;
              m.sim.homeZ = spawnZ;
              m.sim.x = spawnX;
              m.sim.z = spawnZ;
              m.sim.yaw = Math.atan2(this.body.x - spawnX, this.body.z - spawnZ);
              m.sim.state = 'idle';
              m.sim.timer = 0;
              m.sim.cooldown = 0;
              m.sim.stillTimer = 0;
              m.sim.stealProgress = 0;
              m.sim.chargeVx = 0;
              m.sim.chargeVz = 0;
              m.sim.stareTimer = 0;
              m.sim.headTilt = 0;
              m.sim.pullTimer = 0;
              m.sim.struggleProgress = 0;
              m.sim.reactionGraceTimer = 0;
              m.sim.fleeGraceTimer = 0;
              m.sim.activeTimer = 0;
              m.sim.dissolveTimer = 0;
              m.sim.hangHeight = chosenArchetype === 'vine_hanged' ? 3.8 : 0;
              m.group.scale.setScalar(1);
              m.group.visible = true;

              candidate.triggered = true;
              this.activeEncounter = {
                slot: candidate,
                monsterIdx,
                timeActive: 0,
              };
            }
          }
        }
      }
    }

    if (!this.activeEncounter) {
      this.isBeingDragged = false;
      this.activeDragStruggle = 0;
      this.activeDragMonsterName = null;
      this.dragIntensity = Math.max(0, this.dragIntensity - dt * 1.6);
      for (const m of this.world.monsters) {
        m.group.visible = false;
      }
      return;
    }

    this.activeEncounter.timeActive += dt;
    const m = this.world.monsters[this.activeEncounter.monsterIdx];
    this.world.monsters.forEach((other, idx) => {
      if (idx !== this.activeEncounter?.monsterIdx) {
        other.group.visible = false;
      }
    });

    m.phase += dt;
    m.group.visible = true;

    const roadInfo = nearestRoadPoint(this.body.x, this.body.z);
    const inPuddle = isPointInMirrorPuddle(this.body.x, this.body.z);
    const playerAltitude = Math.max(0, this.body.y - floorHeightAt(this.body.x, this.body.z));

    const ev = stepMonsterAI(
      m.sim,
      {
        x: this.body.x,
        z: this.body.z,
        forwardX,
        forwardZ,
        speed,
        lookDelta,
        lanternState,
        isMounted: this.body.isMounted,
        inCabin: inSanctuary,
        speedMult,
        reactionMult,
        damageMult: DIFFICULTY_PROFILES[this.settings.difficulty].monsterDamageMult,
        roadNearestX: roadInfo.x,
        roadNearestZ: roadInfo.z,
        roadDist: roadInfo.dist,
        inPuddle,
        struggleInput,
        hasParcelBox: this.getPackedTownIds().length > 0 && !this.thiefStolenTownId,
        recoverParcelInput: false,
        playerAltitude,
        crouching: Boolean(
          this.body.isCrouching && !this.body.isMounted && this.waterZone !== 'deep'
        ),
        breathRevelationSeen: this.hasSeenNarrative('breath_revelation'),
      },
      dt
    );

    const playerEyeY =
      this.body.y + (this.body.isMounted ? PLAYER_MOUNT_EYE_HEIGHT : PLAYER_EYE_HEIGHT);
    animateNightMonsterVisual(
      m,
      floorHeightAt(m.sim.x, m.sim.z),
      this.body.x,
      playerEyeY,
      this.body.z,
      this.elapsed
    );

    const lang = this.settings.language;
    const monsterLabel = getMonsterDisplayName(m.sim.archetype, lang);

    if (ev.triggeredJumpscare) {
      const dmg = Math.round(52 * diff.monsterDamageMult);
      this.health = Math.max(0, this.health - dmg);
      this.jumpscarePendingDeath = this.health <= 0;
      this.jumpscareTimer = this.jumpscareDuration;
      this.jumpscareSeq += 1;
      m.group.visible = false;
      m.group.scale.setScalar(1);
      this.activeEncounter.slot.resolved = true;
      this.activeEncounter = null;
      this.audio.startJumpscareScreamCry();
      this.emitHud();
      return;
    }

    if (ev.stoleParcelBox) {
      const targetParcel = this.getHandParcel() ?? this.carriedParcels[0] ?? null;
      if (targetParcel) {
        this.carriedParcels = this.carriedParcels.filter(
          (p) => p.orderId !== targetParcel.orderId
        );
        if (this.carriedParcels.length === 1 && this.carriedParcels[0].slot === 'rack') {
          this.carriedParcels = [{ ...this.carriedParcels[0], slot: 'hand' }];
        }
        this.stolenParcel = targetParcel;
        this.thiefStolenTownId = targetParcel.townId;
        this.syncActiveParcelVisual();
        this.audio.playFairyScreech();
        this.trauma = Math.max(this.trauma, 0.35);
        this.showToast(
          this.t(
            'Um Ladrão das Sombras roubou sua Caixa Embalada! Corra atrás dele e aperte [E] ou encoste para recuperar!',
            'A Parcel Thief snatched your Packed Box! Chase it and press [E] or touch it to recover!'
          )
        );
        this.emitHud();
      }
    }

    if (ev.recoveredParcelBox) {
      this.completeThiefParcelRecovery(m);
      return;
    }

    // Active drag-into-forest physics & damage loop
    if (m.sim.state === 'pulling') {
      if (this.body.isMounted) {
        this.dismountDragonfly(
          this.t(
            'Arrancado da libélula para dentro da floresta escura!',
            'Yanked off your dragonfly into the dark woods!'
          )
        );
      }
      const dragSpeed = 6.2;
      const dirX = m.sim.pullDirX ?? 1;
      const dirZ = m.sim.pullDirZ ?? 0;
      const resolvedDrag = resolveHorizontalCollision(
        this.body.x + dirX * dragSpeed * dt,
        this.body.y,
        this.body.z + dirZ * dragSpeed * dt,
        PLAYER_RADIUS,
        this.colliders
      );
      this.body.x = resolvedDrag.x;
      this.body.z = resolvedDrag.z;
      this.body.y = floorHeightAt(this.body.x, this.body.z);
      this.health = Math.max(0, this.health - (ev.pullDamage ?? 0));
      if (struggleInput) {
        this.stamina = Math.max(0, this.stamina - 4);
        if (this.stamina <= 0) {
          this.body.staminaExhausted = true;
        }
      }
      this.isBeingDragged = true;
      this.activeDragStruggle = m.sim.struggleProgress ?? 0;
      this.activeDragMonsterName = monsterLabel;
      this.dragIntensity = Math.min(1, 0.65 + (1 - this.health / Math.max(1, this.maxHealth)) * 0.35);
      this.trauma = Math.max(this.trauma, 0.32);

      if (this.health <= 0) {
        this.handlePlayerDeath();
        return;
      }
    } else {
      this.isBeingDragged = false;
      this.activeDragStruggle = 0;
      this.activeDragMonsterName = null;
      this.dragIntensity = Math.max(0, this.dragIntensity - dt * 1.4);
    }

    if (ev.startedPull) {
      this.audio.playPullGrab();
      this.showToast(
        this.t(
          `${monsterLabel} agarrou você! Aperte [E] repetidamente para se soltar!`,
          `${monsterLabel} grabbed you! Mash [E] rapidly to break free!`
        )
      );
    }
    if (ev.brokeFree) {
      const pushX = ev.pushBackDirX ?? 0;
      const pushZ = ev.pushBackDirZ ?? 0;
      const pushed = resolveHorizontalCollision(
        this.body.x + pushX * 1.85,
        this.body.y,
        this.body.z + pushZ * 1.85,
        PLAYER_RADIUS,
        this.colliders
      );
      this.body.x = pushed.x;
      this.body.z = pushed.z;
      this.body.y = floorHeightAt(this.body.x, this.body.z);
      this.trauma = 0.55;
      this.audio.playJump();
      this.showToast(
        this.t(
          'Você se soltou com um empurrão! Corra de volta para a estrada ou para a Libélula!',
          'You shoved free! Sprint back to the road or your Dragonfly!'
        )
      );
    }
    if (ev.startedDissolve) {
      this.audio.playUncannyRustle();
      this.showToast(
        this.t(
          'Após 2 minutos na escuridão, a criatura começou a recuar na névoa...',
          'After 2 minutes in the dark, the creature began fading back into the mist...'
        )
      );
    }
    if (ev.dissolvedTimeout) {
      if (this.thiefStolenTownId) {
        this.restoreStolenParcelSafe(
          this.t(
            'O ladrão desapareceu na névoa e deixou sua encomenda intacta!',
            'The thief vanished into the mist and left your parcel unharmed!'
          )
        );
      } else {
        this.showToast(
          this.t(
            'A criatura desapareceu na névoa — passagem livre!',
            'The creature dissolved into the mist — path clear!'
          )
        );
      }
    }
    if (ev.leaptAtPlayer) {
      this.audio.playSporeLeap();
      this.showToast(
        this.t(
          'Esporo-Rastejante saltou da beira da estrada!',
          'Spore Crawler leapt out from the roadside!'
        )
      );
    }
    if (ev.vanishedEerie) {
      this.audio.playUncannyRustle();
    }
    if (ev.telegraphPan !== null) {
      this.audio.playDirectionalAlert(ev.telegraphPan);
      this.showToast(
        m.sim.archetype === 'spore_crawler'
          ? this.t(
              'Um cogumelo na estrada tremeu! Reduza a velocidade!',
              'A roadside mushroom shivered! Slow down!'
            )
          : this.t(
              'Rugido de Corredor de Espinhos! Corra para os lados ou decole!',
              'Thorn Runner shriek! Sidestep or take flight!'
            )
      );
    }
    if (ev.dewPassedHarmlessly) {
      this.showToast(
        this.t(
          'Você ficou imóvel na luz baixa — o Rastreador de Orvalho foi embora.',
          'You stood still in dim light — the Dew Tracker moved on.'
        )
      );
    }
    if (ev.fairyScared) {
      this.audio.playFairyScreech();
      this.showToast(
        this.t(
          'A luz forte espantou a Fada-Gralha!',
          'Your bright beam scared off the Magpie Fairy!'
        )
      );
    }
    if (ev.stoleItem) {
      if (this.consumables.fairySweets > 0) {
        this.consumables = {
          ...this.consumables,
          fairySweets: this.consumables.fairySweets - 1,
        };
        this.audio.playInteract();
        this.showToast(
          this.t(
            'Uma Fada-Gralha se distraiu com seu Doce Brilhante e deixou sua bolsa intacta!',
            'A Magpie Fairy got distracted by your Glowing Sweet and left your bag untouched!'
          )
        );
      } else {
        const dropTarget = this.getHandParcel() ?? this.carriedParcels[0] ?? null;
        if (dropTarget && !this.droppedBoxTownId) {
          this.carriedParcels = this.carriedParcels.filter(
            (p) => p.orderId !== dropTarget.orderId
          );
          if (this.carriedParcels.length === 1 && this.carriedParcels[0].slot === 'rack') {
            this.carriedParcels = [{ ...this.carriedParcels[0], slot: 'hand' }];
          }
          this.droppedParcel = dropTarget;
          this.droppedBoxTownId = dropTarget.townId;
          this.syncActiveParcelVisual();
          const dx = this.body.x + (Math.random() - 0.5) * 4.5;
          const dz = this.body.z + (Math.random() - 0.5) * 4.5;
          const dy = floorHeightAt(dx, dz);
          this.world.droppedParcelGroup.position.set(dx, dy, dz);
          this.world.droppedParcelGroup.scale.setScalar(
            getOrderBoxScaleFactor(dropTarget.potionCount ?? 1)
          );
          this.world.droppedParcelGroup.visible = true;
          this.world.droppedParcelInteractable.x = dx;
          this.world.droppedParcelInteractable.y = dy + 0.35;
          this.world.droppedParcelInteractable.z = dz;
          this.audio.playFairyScreech();
          this.showToast(
            this.t(
              'Fada-Gralha derrubou sua Caixa Embalada no chão! Recupere [E] antes de partir!',
              'Magpie Fairy knocked your Packed Box onto the ground! Pick it up [E] before leaving!'
            )
          );
        } else {
          const stolen = this.stealOneBagItem();
          this.audio.playFairyScreech();
          this.showToast(
            stolen
              ? this.t(
                  `Uma Fada-Gralha roubou ${stolen} no escuro! Aponte luz forte [F/Botão Dir.]!`,
                  `A Magpie Fairy stole ${stolen} in the dark! Shine bright light [F/Right Click]!`
                )
              : this.t(
                  'Uma Fada-Gralha tentou mexer na sua bolsa no escuro!',
                  'A Magpie Fairy rummaged through your bag in the dark!'
                )
          );
        }
      }
      this.emitHud();
    }
    if (ev.hitPlayer && !ev.startedPull) {
      this.health = Math.max(0, this.health - 22);
      const oilLoss = hasFragileProtection(this.upgrades) ? 3 : 8;
      this.lanternOil = Math.max(0, this.lanternOil - oilLoss);
      this.trauma = 0.85;
      this.hitstopTimer = 0.045;
      this.audio.playHurt();
      const hitDetail =
        m.sim.archetype === 'moss_statue'
          ? this.t(
              'Estátua de Musgo (mantenha no seu campo de visão!)',
              'Moss Statue (keep it in your line of sight!)'
            )
          : m.sim.archetype === 'shadow_puller'
          ? this.t(
              'Puxador das Sombras (não desvie o olhar!)',
              'Shadow Puller (do not look away!)'
            )
          : m.sim.archetype === 'dew_tracker'
          ? this.t(
              'Rastreador de Orvalho (fique imóvel na luz baixa por 1,5s!)',
              'Dew Tracker (hold still in dim light for 1.5s!)'
            )
          : m.sim.archetype === 'spore_crawler'
          ? this.t(
              'Esporo-Rastejante (passe devagar perto dos cogumelos!)',
              'Spore Crawler (walk slowly past the giant caps!)'
            )
          : m.sim.archetype === 'drowned_reflection'
          ? this.t(
              'Reflexo Afogado (mantenha no olhar ao cruzar a rota!)',
              'Drowned Reflection (hold your gaze steady along the route!)'
            )
          : m.sim.archetype === 'vine_hanged'
          ? this.t(
              'Enforcado de Cipó (apague o lampião [F] sob os galhos!)',
              'Vine Hanged (snuff your lantern [F] beneath the branches!)'
            )
          : monsterLabel;
      this.showToast(this.t(`Atingido por ${hitDetail}!`, `Hit by ${hitDetail}!`));
      if (this.health <= 0) {
        this.handlePlayerDeath();
        return;
      }
      this.emitHud();
    }

    const distToPlayer = Math.hypot(m.sim.x - this.body.x, m.sim.z - this.body.z);
    const finishedPassive =
      (m.sim.state === 'passing' || m.sim.state === 'scared') && m.sim.timer <= 0.15;
    const despawnLimit = !isHostileArchetype(m.sim.archetype)
      ? 36
      : m.sim.state === 'fleeing'
      ? 88
      : 54;
    if (
      finishedPassive ||
      ev.dissolvedTimeout ||
      (distToPlayer > despawnLimit && m.sim.state !== 'pulling' && m.sim.state !== 'dissolving')
    ) {
      if (this.thiefStolenTownId) {
        this.restoreStolenParcelSafe(
          this.t(
            'Sua encomenda perdida voltou em segurança para a bolsa!',
            'Your lost parcel returned safely to your bag!'
          )
        );
      }
      m.group.visible = false;
      m.group.scale.setScalar(1);
      this.activeEncounter.slot.resolved = true;
      this.activeEncounter = null;
    }
  }

  private isFacingMonster(mx: number, my: number, mz: number, minDot = 0.72): boolean {
    this.camera.getWorldDirection(this._forward);
    this._v1.set(
      mx - this.camera.position.x,
      my - this.camera.position.y,
      mz - this.camera.position.z
    );
    const len = this._v1.length();
    if (len < 0.05) return true;
    this._v1.divideScalar(len);
    return this._forward.dot(this._v1) >= minDot;
  }

  private getCurrentRayOccluderDistance(
    originX: number,
    originZ: number,
    minCamDist = 0
  ): number {
    let nearestOccluderDist = Infinity;
    const groundHits = this.raycaster.intersectObjects(this.world.groundSurfaceTargets, true);
    for (let i = 0; i < groundHits.length; i++) {
      if (groundHits[i].distance >= minCamDist) {
        nearestOccluderDist = groundHits[i].distance;
        break;
      }
    }
    if (originX * originX + originZ * originZ < 225 && this.world.cabinOccluderTargets.length > 0) {
      const cabinHits = this.raycaster.intersectObjects(this.world.cabinOccluderTargets, true);
      for (let i = 0; i < cabinHits.length; i++) {
        if (cabinHits[i].distance >= minCamDist) {
          if (cabinHits[i].distance < nearestOccluderDist) {
            nearestOccluderDist = cabinHits[i].distance;
          }
          break;
        }
      }
    }
    return nearestOccluderDist;
  }

  private getPlayerEyeReachHeight(): number {
    return (
      this.body.y +
      (this.body.isMounted
        ? PLAYER_MOUNT_EYE_HEIGHT
        : this.cabinFloorCamLift +
          (this.body.isCrouching ? PLAYER_CROUCH_EYE_HEIGHT : PLAYER_EYE_HEIGHT))
    );
  }

  private updateGazeInteractables() {
    const lang = this.settings.language;
    if (this.thiefStolenTownId !== null && this.activeEncounter) {
      const m = this.world.monsters[this.activeEncounter.monsterIdx];
      if (m && m.sim.archetype === 'parcel_thief' && m.sim.state === 'fleeing') {
        const dist = Math.hypot(m.sim.x - this.body.x, m.sim.z - this.body.z);
        if (dist <= 3.6 && this.isFacingMonster(m.sim.x, m.group.position.y + 0.9, m.sim.z, 0.72)) {
          this.activeInteractable = null;
          this.activeShelfTarget = null;
          this.activePrompt = {
            label: getMonsterDisplayName('parcel_thief', lang),
            hint: this.t('[E] Recuperar Encomenda Roubada', '[E] Recover Stolen Parcel'),
            available: true,
          };
          return;
        }
      }
    }

    const thirdPersonActive = this.isThirdPersonCameraActive();
    this._rayEyeOrigin.set(this.body.x, this.getPlayerEyeReachHeight(), this.body.z);
    const camToEyeDist = thirdPersonActive
      ? this._rayEyeOrigin.distanceTo(this.camera.position)
      : 0;
    this.camera.getWorldDirection(this._rayCamForward);

    // 1. Strict direct center-crosshair raycast (must aim directly at target, within radius, and unobstructed)
    this.raycaster.setFromCamera(this._ndcCenter, this.camera);
    this.raycaster.far = camToEyeDist + 4.2;
    const nearbyTargets = this._nearbyRaycastTargets;
    nearbyTargets.length = 0;
    const eyeX = this._rayEyeOrigin.x;
    const eyeY = this._rayEyeOrigin.y;
    const eyeZ = this._rayEyeOrigin.z;
    for (let i = 0; i < this.world.interactableTargets.length; i++) {
      const target = this.world.interactableTargets[i];
      if (!target.visible) continue;
      target.getWorldPosition(this._rayWorldPos);
      const dx = this._rayWorldPos.x - eyeX;
      const dy = this._rayWorldPos.y - eyeY;
      const dz = this._rayWorldPos.z - eyeZ;
      if (dx * dx + dy * dy + dz * dz <= 100) {
        nearbyTargets.push(target);
      }
    }
    const hits =
      nearbyTargets.length > 0 ? this.raycaster.intersectObjects(nearbyTargets, true) : [];
    const minValidOccluderCamDist = thirdPersonActive ? Math.max(0, camToEyeDist - 0.15) : 0;
    const nearestOccluderDist =
      hits.length > 0
        ? this.getCurrentRayOccluderDistance(eyeX, eyeZ, minValidOccluderCamDist)
        : Infinity;

    this.activeShelfTarget = null;
    this.activeOrderBoardTarget = null;
    let nextHighlightedSlot: number | null = null;
    let nextHighlightedBoardSlot: number | null = null;
    let best: InteractableInfo | null = null;

    const matchedHits = this._matchedGazeHits;
    matchedHits.length = 0;

    for (const hit of hits) {
      if (hit.distance > nearestOccluderDist + 0.02) {
        break;
      }
      if (thirdPersonActive) {
        this._rayHitToEye.subVectors(hit.point, this._rayEyeOrigin);
        if (this._rayHitToEye.dot(this._rayCamForward) < -0.15) {
          continue;
        }
      }
      const reachDist = thirdPersonActive
        ? this._rayEyeOrigin.distanceTo(hit.point)
        : hit.distance;
      const id = hit.object.userData.interactableId as string | undefined;
      if (!id) continue;

      if (id.startsWith('order_board_slip_') || id === 'order_board_frame') {
        if (
          this.body.isMounted ||
          !isDirectInteractableHitValid(reachDist, 2.55, Infinity) ||
          hit.distance > nearestOccluderDist + 0.02
        ) {
          break;
        }
        const slotIdx = hit.object.userData.orderBoardSlotIndex as number | undefined;
        if (id.startsWith('order_board_slip_') && slotIdx !== undefined) {
          const order = this.getVisibleOrderForBoardSlot(slotIdx);
          if (order) {
            nextHighlightedBoardSlot = slotIdx;
            this.activeOrderBoardTarget = { slotIndex: slotIdx, orderId: order.id };
            break;
          }
          continue;
        }
        this.activeOrderBoardTarget = { slotIndex: -1, orderId: null };
        break;
      }

      if (id.startsWith('potion_shelf_slot_') || id === 'potion_shelf_frame') {
        if (
          this.body.isMounted ||
          !isDirectInteractableHitValid(reachDist, 2.55, Infinity) ||
          hit.distance > nearestOccluderDist + 0.02
        ) {
          break;
        }

        if ((this.isHoldingPotion() && this.equippedPotionId) || this.isHoldingPolaroidFilm()) {
          const placeItem: ShelfSlotItem = this.isHoldingPolaroidFilm()
            ? 'polaroid_film'
            : this.equippedPotionId!;
          const slotIdx = hit.object.userData.shelfSlotIndex as number | undefined;
          if (id.startsWith('potion_shelf_slot_') && slotIdx !== undefined) {
            if (this.shelfSlots[slotIdx] === null) {
              this.activeShelfTarget = { kind: 'place', slotIndex: slotIdx, item: placeItem };
              break;
            }
            // Looking straight at an already occupied slot: stop raycast without placing over it
            break;
          }
          const preferredTier = hit.object.userData.shelfTier as number | undefined;
          const freeSlot = this.world.getNearestFreeShelfSlotForHit(
            hit.point,
            this.shelfSlots,
            preferredTier
          );
          this.activeShelfTarget = {
            kind: 'place',
            slotIndex: freeSlot !== null ? freeSlot : -1,
            item: placeItem,
          };
          break;
        }

        if (this.leftHandItem === 'none') {
          const slotIdx = hit.object.userData.shelfSlotIndex as number | undefined;
          if (id.startsWith('potion_shelf_slot_') && slotIdx !== undefined) {
            const slotItem = this.shelfSlots[slotIdx];
            if (slotItem !== null) {
              nextHighlightedSlot = slotIdx;
              this.activeShelfTarget = {
                kind: 'take',
                slotIndex: slotIdx,
                item: slotItem,
                potionId: slotItem !== 'polaroid_film' ? slotItem : undefined,
              };
              break;
            }
            continue;
          }
          // Hit wooden frame/plank while empty-handed -> prevent outdoor targets behind wall from leaking
          break;
        }

        // Holding parcel box or another item while looking at shelf
        break;
      }

      const candidate = this.getInteractableById(id);
      if (!candidate) continue;
      if (this.isInteractableSkipped(candidate)) continue;
      if (
        !isDirectInteractableHitValid(reachDist, candidate.radius, Infinity) ||
        hit.distance > nearestOccluderDist + 0.02
      ) {
        // Stop raycast on opaque out-of-range objects so targets behind stations/furniture cannot be hit through them
        break;
      }
      matchedHits.push({ candidate, hit });
      if (
        candidate.kind !== 'window_curtain' &&
        !(candidate.kind === 'study_desk' && !this.hasRecipeBook)
      ) {
        break;
      }
    }

    if (!this.activeOrderBoardTarget && !this.activeShelfTarget && matchedHits.length > 0) {
      const candidateHits = this._gazeCandidateHits;
      candidateHits.length = 0;
      for (let i = 0; i < matchedHits.length; i++) {
        const entry = matchedHits[i];
        candidateHits.push({
          id: entry.candidate.id,
          kind: entry.candidate.kind,
          distance: entry.hit.distance,
        });
      }
      const prioritized = resolveDeskAndCurtainRaycastPriority(candidateHits, {
        hasPolaroidCamera: this.hasPolaroidCamera,
        hasBestiaryKit: this.hasBestiaryKit,
        hasRecipeBook: this.hasRecipeBook,
      });
      if (prioritized) {
        const chosenEntry = matchedHits.find((m) => m.candidate.id === prioritized.id);
        best = chosenEntry?.candidate ?? this.getInteractableById(prioritized.id) ?? null;
        this.aimedGalleryPinId =
          best && best.id === 'photo_gallery_board' && chosenEntry
            ? this.resolveGalleryPinIdAtWorldPoint(chosenEntry.hit.point)
            : null;
      }
    }
    if (!best || best.id !== 'photo_gallery_board') {
      this.aimedGalleryPinId = null;
    }

    if (nextHighlightedSlot !== this.highlightedShelfSlot) {
      this.highlightedShelfSlot = nextHighlightedSlot;
      this.world.syncPotionShelf(this.shelfSlots, this.highlightedShelfSlot);
    }

    if (nextHighlightedBoardSlot !== this.highlightedOrderBoardSlot) {
      this.highlightedOrderBoardSlot = nextHighlightedBoardSlot;
      this.syncOrderBoardVisual();
    }

    if (this.activeOrderBoardTarget) {
      this.activeInteractable = null;
      if (this.activeOrderBoardTarget.orderId) {
        const order = this.deliveries.find((d) => d.id === this.activeOrderBoardTarget!.orderId);
        if (order) {
          const isContract = this.activeContractOrderIds.includes(order.id);
          this.activePrompt = getOrderBoardSlipPrompt(order, isContract, lang);
          return;
        }
      }
      const isNight = isNightPeriod(this.hourFloat);
      const hasOpen = this.deliveries.some((d) => !d.delivered);
      this.activePrompt =
        !isNight || !hasOpen
          ? getOrderBoardEmptyPrompt(isNight, this.activeContractOrderIds.length > 0, lang)
          : {
              label: this.t('Mural de Pedidos', 'Order Board'),
              hint: this.t('Mural de Pedidos', 'Order Board'),
              available: false,
            };
      return;
    }

    if (this.activeShelfTarget) {
      this.activeInteractable = null;
      if (this.activeShelfTarget.kind === 'place') {
        const isFilm = this.activeShelfTarget.item === 'polaroid_film';
        if (isFilm || this.equippedPotionId) {
          const itemLabel = isFilm
            ? this.t('Filme Polaroid', 'Polaroid Film')
            : getPotionName(this.equippedPotionId!, lang);
          this.activePrompt =
            this.activeShelfTarget.slotIndex >= 0
              ? {
                  label: '',
                  hint: this.t(`[E] Guardar ${itemLabel}`, `[E] Store ${itemLabel}`),
                  available: true,
                }
              : {
                  label: this.t('Estante da Cabana', 'Cabin Shelf'),
                  hint: this.t('Estante Cheia', 'Shelf Full'),
                  available: false,
                };
          return;
        }
      }
      if (this.activeShelfTarget.kind === 'take') {
        if (this.activeShelfTarget.item === 'polaroid_film') {
          this.activePrompt = {
            label: '',
            hint: this.t('[E] FILME POLAROID', '[E] Polaroid Film'),
            available: true,
          };
          return;
        }
        if (this.activeShelfTarget.potionId) {
          const potionName = getPotionName(this.activeShelfTarget.potionId, lang);
          this.activePrompt = {
            label: '',
            hint: this.t(`[E] ${potionName.toUpperCase()}`, `[E] ${potionName}`),
            available: true,
          };
          return;
        }
      }
    }

    if (this.body.isMounted && !best) {
      this.activeInteractable = null;
      this.activePrompt = null;
      return;
    }

    this.activeInteractable = best;
    if (best) {
      const locPrompt = getLocalizedInteractablePrompt(best, lang);
      if (best.kind === 'plant_bed') {
        const bed = this.gardenBeds.find((b) => b.id === best!.id);
        if (bed) {
          // [Canteiros Progressivos 2 -> 6] Mostra custo progressivo em canteiros trancados
          if (!isGardenBedUnlocked(bed)) {
            const unlockedCount = getUnlockedGardenBedCount(this.gardenBeds);
            const targetNumber = Math.min(MAX_GARDEN_BEDS, unlockedCount + 1);
            const cost = getNextGardenBedUpgradeCost(unlockedCount) ?? 500;
            const canAfford = this.barkCoins >= cost;
            this.activePrompt = {
              label: this.t(
                `Canteiro Trancado (${targetNumber}/${MAX_GARDEN_BEDS})`,
                `Locked Garden Bed (${targetNumber}/${MAX_GARDEN_BEDS})`
              ),
              hint: canAfford
                ? this.t(
                    `[E] Liberar ${targetNumber}º Canteiro · ${cost} moedas`,
                    `[E] Unlock Bed #${targetNumber} · ${cost} coins`
                  )
                : this.t(
                    `Canteiro Trancado (${cost} moedas)`,
                    `Locked Garden Bed (${cost} coins)`
                  ),
              available: canAfford,
            };
            return;
          }
          if (bed.stage === 'ready' && bed.ingredientId) {
            const ingDisp = getIngredientName(
              bed.ingredientId,
              lang,
              INGREDIENT_NAMES[bed.ingredientId]
            );
            this.activePrompt = {
              label: this.t(`Canteiro · ${ingDisp}`, `Garden Bed · ${ingDisp}`),
              hint: this.t(`[E] Colher ${ingDisp}`, `[E] Harvest ${ingDisp}`),
              available: true,
            };
            return;
          }
          if (bed.stage === 'empty') {
            const totalSeeds = this.getTotalPlantableSeedsCount();
            this.activePrompt = {
              label: this.t('Canteiro Vazio', 'Empty Garden Bed'),
              hint:
                totalSeeds > 0
                  ? this.t('[E] Plantar Muda', '[E] Plant Seedling')
                  : this.t('Canteiro Vazio', 'Empty Garden Bed'),
              available: totalSeeds > 0,
            };
            return;
          }
          if (bed.stage === 'planted_dry' && bed.ingredientId) {
            const ingDisp = getIngredientName(
              bed.ingredientId,
              lang,
              INGREDIENT_NAMES[bed.ingredientId]
            );
            const hasCanWater = this.dragonflyCare.wateringCanWater > 0;
            this.activePrompt = {
              label: this.t(
                `Muda de ${ingDisp} (Seca)`,
                `${ingDisp} Seedling (Dry)`
              ),
              hint: !this.hasWateringCan
                ? this.t(
                    `Muda de ${ingDisp} (Seca)`,
                    `${ingDisp} Seedling (Dry)`
                  )
                : hasCanWater
                ? this.t(
                    `[E] Regar ${ingDisp} (${this.dragonflyCare.wateringCanWater}/${MAX_WATERING_CAN_WATER})`,
                    `[E] Water ${ingDisp} (${this.dragonflyCare.wateringCanWater}/${MAX_WATERING_CAN_WATER})`
                  )
                : this.t(
                    `Regador Vazio (0/${MAX_WATERING_CAN_WATER})`,
                    `Watering Can Empty (0/${MAX_WATERING_CAN_WATER})`
                  ),
              available: this.hasWateringCan && hasCanWater,
            };
            return;
          }
          if (bed.stage === 'growing' && bed.ingredientId) {
            const ingDisp = getIngredientName(
              bed.ingredientId,
              lang,
              INGREDIENT_NAMES[bed.ingredientId]
            );
            this.activePrompt = {
              label: this.t(`${ingDisp} Crescendo`, `${ingDisp} Growing`),
              hint: this.t(
                `${ingDisp} Crescendo (${bed.nightsRemaining}d)`,
                `${ingDisp} Growing (${bed.nightsRemaining}d)`
              ),
              available: false,
            };
            return;
          }
        }
      }
      if (best.kind === 'bat') {
        const bat = this.world.bats.find((b) => b.id === best!.id);
        if (bat && bat.scaredTimer > 0) {
          this.activePrompt = {
            label: locPrompt.label,
            hint: this.t('Morcego assustado', 'Startled bat'),
            available: false,
          };
          return;
        }
        this.activePrompt = {
          label: locPrompt.label,
          hint: locPrompt.hint,
          available: true,
        };
        return;
      }
      if (best.kind === 'critter') {
        const crit = this.world.critters.find((c) => c.id === best!.id);
        const critDisp = crit
          ? getFaunaCopy(crit.kind, lang, {
              label: best.label,
              hint: best.hint,
              dropLabel: crit.dropLabel,
            }).label
          : locPrompt.label;
        if (crit && crit.scaredTimer > 0) {
          this.activePrompt = {
            label: critDisp,
            hint: this.t(`${critDisp} assustado`, `${critDisp} startled`),
            available: false,
          };
          return;
        }
        if (crit && (crit.captured || crit.cooldown > 0)) {
          this.activePrompt = {
            label: critDisp,
            hint: this.t(`${critDisp} descansando`, `${critDisp} resting`),
            available: false,
          };
          return;
        }
        if (crit) {
          const fc = getFaunaCopy(crit.kind, lang, {
            label: best.label,
            hint: best.hint,
            dropLabel: crit.dropLabel,
          });
          this.activePrompt = {
            label: fc.label,
            hint: fc.hint,
            available: true,
          };
          return;
        }
      }
      if (best.kind === 'delivery_box' && best.townId) {
        const order = this.getOrderForDeliveryInteractable(best.id);
        if (order) {
          const isNight = isNightPeriod(this.hourFloat);
          const hasMatchingBox = this.carriedParcels.some((p) => p.orderId === order.id);
          const townDisp = getTownName(order.townId, lang, order.townName);
          const recipDisp = getRecipientName(order.recipient, lang);
          const houseDisp = order.houseLabel
            ? getHouseLabel(order.townId, order.houseNumber, lang, order.houseLabel)
            : townDisp;
          this.activePrompt = {
            label: this.t(
              `Destinatário · ${recipDisp} (${houseDisp})`,
              `Recipient · ${recipDisp} (${houseDisp})`
            ),
            hint: !isNight
              ? this.t(
                  `Entregas apenas à noite · ${recipDisp}`,
                  `Deliveries closed by day · ${recipDisp}`
                )
              : hasMatchingBox
              ? this.t(
                  `[E] Entregar Caixa · ${recipDisp}`,
                  `[E] Deliver Box · ${recipDisp}`
                )
              : this.t(
                  `[E] Falar com ${recipDisp}`,
                  `[E] Talk to ${recipDisp}`
                ),
            available: true,
          };
          return;
        }
      }
      if (best.kind === 'bed') {
        const isNight = isNightPeriod(this.hourFloat);
        this.activePrompt = {
          label: locPrompt.label,
          hint: isNight
            ? this.t('[E] Dormir até a Tarde Seguinte', '[E] Sleep until Next Afternoon')
            : this.t('[E] Descansar até o Anoitecer', '[E] Rest until Dusk'),
          available: true,
        };
        return;
      }
      if (best.kind === 'photo_gallery') {
        const totalPinned = Math.min(
          48,
          this.bestiaryDiscoveredIds.length + this.scenicPolaroidPhotos.length
        );
        this.activePrompt = {
          label: locPrompt.label,
          hint:
            totalPinned > 0
              ? this.t(
                  `[E] Abrir Mural de Fotos (${totalPinned})`,
                  `[E] Open Photo Board (${totalPinned})`
                )
              : this.t('[E] Abrir Mural de Fotos', '[E] Open Photo Board'),
          available: true,
        };
        return;
      }
      if (best.kind === 'empty_flask_basket') {
        this.activePrompt = this.isHoldingEmptyFlask()
          ? {
              label: locPrompt.label,
              hint: this.t('Frasco Vazio em Mãos', 'Empty Flask in Hand'),
              available: false,
            }
          : {
              label: locPrompt.label,
              hint: locPrompt.hint,
              available: true,
            };
        return;
      }
      if (best.kind === 'cauldron') {
        const evalMix = this.getCachedCauldronEval(lang);
        const count = this.cauldronIngredients.length;
        const hearthLit = canCauldronHeat(this.cabinFireState);
        const cauldronTitle = this.t('CALDEIRÃO', 'CAULDRON');
        if (evalMix.state === 'spoiled') {
          this.activePrompt = {
            label: cauldronTitle,
            hint: this.t('[F] Esvaziar Caldeirão', '[F] Empty Cauldron'),
            available: true,
          };
          return;
        }
        if (evalMix.state === 'ready' && evalMix.craftResult) {
          if (this.isHoldingEmptyFlask()) {
            this.activePrompt = {
              label: cauldronTitle,
              hint: this.t(
                `[E] Engarrafar ${evalMix.craftResult.title} · [F] Esvaziar`,
                `[E] Bottle ${evalMix.craftResult.title} · [F] Empty`
              ),
              available: true,
            };
            return;
          }
          if (
            hearthLit &&
            this.isHoldingIngredient() &&
            this.equippedIngredientId &&
            count < MAX_CAULDRON_INGREDIENTS
          ) {
            const ingDisp = getIngredientName(
              this.equippedIngredientId,
              lang,
              INGREDIENT_NAMES[this.equippedIngredientId]
            );
            this.activePrompt = {
              label: cauldronTitle,
              hint: this.t(
                `[E] Adicionar ${ingDisp} · [F] Esvaziar`,
                `[E] Add ${ingDisp} · [F] Empty`
              ),
              available: true,
            };
            return;
          }
          this.activePrompt = {
            label: cauldronTitle,
            hint: this.t(
              `${evalMix.craftResult.title} pronto · [F] Esvaziar`,
              `${evalMix.craftResult.title} ready · [F] Empty`
            ),
            available: false,
          };
          return;
        }
        if (!hearthLit) {
          const coldTitle = this.t('CALDEIRÃO FRIO', 'COLD CAULDRON');
          this.activePrompt = {
            label: coldTitle,
            hint:
              count > 0
                ? this.t('CALDEIRÃO FRIO · [F] Esvaziar', 'COLD CAULDRON · [F] Empty')
                : coldTitle,
            available: false,
          };
          return;
        }
        if (
          this.isHoldingIngredient() &&
          this.equippedIngredientId &&
          count < MAX_CAULDRON_INGREDIENTS
        ) {
          const ingDisp = getIngredientName(
            this.equippedIngredientId,
            lang,
            INGREDIENT_NAMES[this.equippedIngredientId]
          );
          this.activePrompt = {
            label: cauldronTitle,
            hint:
              count > 0
                ? this.t(
                    `[E] Adicionar ${ingDisp} · [F] Esvaziar`,
                    `[E] Add ${ingDisp} · [F] Empty`
                  )
                : this.t(`[E] Adicionar ${ingDisp}`, `[E] Add ${ingDisp}`),
            available: true,
          };
          return;
        }
        this.activePrompt = {
          label: cauldronTitle,
          hint:
            count > 0
              ? this.t('CALDEIRÃO · [F] Esvaziar', 'CAULDRON · [F] Empty')
              : cauldronTitle,
          available: false,
        };
        return;
      }
      if (best.kind === 'packing_station') {
        const activeOrders = this.getUnpackedActiveOrders();
        const benchTitle = this.t('MESA DE EMBALAGEM', 'PACKING BENCH');
        if (this.packingBenchPotions.length === 0) {
          if (this.isHoldingPotion() && this.equippedPotionId) {
            const potDisp = getPotionName(this.equippedPotionId, lang);
            this.activePrompt = {
              label: benchTitle,
              hint: this.t(
                `[E] Colocar ${potDisp} na Caixa`,
                `[E] Place ${potDisp} in Crate`
              ),
              available: true,
            };
            return;
          }
          this.activePrompt = {
            label: benchTitle,
            hint: benchTitle,
            available: false,
          };
          return;
        }
        const benchPid = this.packingBenchPotions[0];
        const benchPotDisp = getPotionName(benchPid, lang);
        const benchCount = this.packingBenchPotions.length;
        const matchingOrder = activeOrders.find((o) => o.potionId === benchPid);
        const reqCount = matchingOrder ? getOrderRequiredCount(matchingOrder) : 1;
        const maxParcels = getMaxActiveParcels(this.upgrades);

        if (
          this.isHoldingPotion() &&
          this.equippedPotionId === benchPid &&
          benchCount < reqCount
        ) {
          this.activePrompt = {
            label: benchTitle,
            hint: this.t(
              `[E] Adicionar ${benchPotDisp} · [F] Retirar`,
              `[E] Add ${benchPotDisp} · [F] Remove`
            ),
            available: true,
          };
          return;
        }

        if (matchingOrder && benchCount < reqCount) {
          this.activePrompt = {
            label: benchTitle,
            hint: this.t(
              `Caixa (${benchCount}/${reqCount} ${benchPotDisp}) · [F] Retirar`,
              `Crate (${benchCount}/${reqCount} ${benchPotDisp}) · [F] Remove`
            ),
            available: false,
          };
          return;
        }

        const canSeal =
          Boolean(matchingOrder) &&
          benchCount >= reqCount &&
          this.carriedParcels.length < maxParcels;
        if (canSeal && matchingOrder) {
          const slotLabel = this.carriedParcels.some((p) => p.slot === 'hand')
            ? this.t(' → Traseira da Libélula', ' → Dragonfly Rear Rack')
            : '';
          const qtyPrefix = reqCount >= 2 ? `${reqCount}x ` : '';
          this.activePrompt = {
            label: benchTitle,
            hint: this.t(
              `[E] Lacrar Caixa (${qtyPrefix}${benchPotDisp}${slotLabel}) · [F] Retirar`,
              `[E] Seal Box (${qtyPrefix}${benchPotDisp}${slotLabel}) · [F] Remove`
            ),
            available: true,
          };
          return;
        }
        this.activePrompt = {
          label: benchTitle,
          hint: this.t(
            `[E] Retirar ${benchPotDisp}`,
            `[E] Remove ${benchPotDisp}`
          ),
          available: true,
        };
        return;
      }
      if (best.kind === 'oil_barrel') {
        if (this.carryingPurchasedOilBarrel) {
          this.activePrompt = {
            label: this.t('Barril de Óleo Solar', 'Solar Oil Barrel'),
            hint: this.t('[E] Reabastecer Barril', '[E] Refill Barrel'),
            available: true,
          };
          return;
        }
        if (this.cabinOilCharges > 0) {
          this.activePrompt = {
            label: locPrompt.label,
            hint: this.t(
              `[E] Encher Lampião (${this.cabinOilCharges}/${MAX_CABIN_OIL_CHARGES})`,
              `[E] Refill Lantern (${this.cabinOilCharges}/${MAX_CABIN_OIL_CHARGES})`
            ),
            available: true,
          };
          return;
        }
        this.activePrompt = {
          label: this.t('Barril de Óleo Solar', 'Solar Oil Barrel'),
          hint: this.t('Barril de Óleo Solar (Vazio)', 'Solar Oil Barrel (Empty)'),
          available: false,
        };
        return;
      }
      if (best.kind === 'watering_can') {
        this.activePrompt = this.hasWateringCan
          ? {
              label: this.t('Suporte do Regador (Vazio)', 'Watering Can Rack (Empty)'),
              hint: this.t('[E / G] Guardar regador', '[E / G] Store watering can'),
              available: true,
            }
          : {
              label: locPrompt.label,
              hint: locPrompt.hint,
              available: true,
            };
        return;
      }
      if (best.kind === 'coat_rack') {
        this.activePrompt = this.hasRaincoat
          ? {
              label: locPrompt.label,
              hint: this.wearingRaincoat
                ? this.t('[E] Tirar e pendurar Capa de Chuva', '[E] Take Off & Hang Raincoat')
                : this.t('[E] Pendurar Capa de Chuva no cabideiro', '[E] Hang Raincoat on Rack'),
              available: true,
            }
          : {
              label: locPrompt.label,
              hint: locPrompt.hint,
              available: true,
            };
        return;
      }
      if (best.kind === 'mushroom_coat_rack') {
        this.activePrompt = this.hasMushroomCoat
          ? {
              label: locPrompt.label,
              hint: this.wearingMushroomCoat
                ? this.t('[E] Guardar Casaco de Cogumelos', '[E] Store Mushroom Coat')
                : this.t('[E] Pendurar Casaco de Cogumelos', '[E] Hang Mushroom Coat'),
              available: true,
            }
          : {
              label: locPrompt.label,
              hint: this.t('[E] CASACO DE COGUMELOS', '[E] MUSHROOM COAT'),
              available: true,
            };
        return;
      }
      if (best.kind === 'lamp_cord') {
        this.activePrompt = {
          label: locPrompt.label,
          hint: this.cabinLampOn
            ? this.t('[E] Apagar Luminária', '[E] Turn Light Off')
            : this.t('[E] Acender Luminária', '[E] Turn Light On'),
          available: true,
        };
        return;
      }
      if (best.kind === 'window_curtain') {
        const ctrl = this.world.cabinDecor.windowControllers.get(best.id);
        const isOpen = ctrl ? ctrl.isOpen : true;
        this.activePrompt = {
          label: locPrompt.label,
          hint: isOpen
            ? this.t('[E] Fechar Cortina', '[E] Close Curtain')
            : this.t('[E] Abrir Cortina', '[E] Open Curtain'),
          available: true,
        };
        return;
      }
      if (best.kind === 'cabin_door') {
        const isOpen = this.world.cabinDecor.isDoorOpen();
        this.activePrompt = {
          label: locPrompt.label,
          hint: isOpen
            ? this.t('[E] Fechar Porta', '[E] Close Door')
            : this.t('[E] Abrir Porta', '[E] Open Door'),
          available: true,
        };
        return;
      }
      if (best.kind === 'campfire') {
        this.activePrompt = {
          label: locPrompt.label,
          hint: this.t('[E] Aquecer as Mãos', '[E] Warm Hands'),
          available: true,
        };
        return;
      }
      if (best.kind === 'dragonfly_plush') {
        this.activePrompt = {
          label: locPrompt.label,
          hint:
            this.getActiveControlMode() === 'touch'
              ? this.t('Toque para espremer pelúcia', 'Tap to squeeze plushie')
              : this.t('[E] Apertar Pelúcia', '[E] Squeeze Plushie'),
          available: true,
        };
        return;
      }
      if (best.kind === 'cabin_mirror') {
        this.activePrompt = {
          label: this.t('Espelho da Cabana', 'Full-Body Mirror'),
          hint:
            this.getActiveControlMode() === 'touch'
              ? this.t('Toque para olhar no espelho', 'Tap to look in mirror')
              : this.t('[E] Olhar no Espelho', '[E] Look in Mirror'),
          available: true,
        };
        return;
      }
      if (best.kind === 'town_crystals') {
        this.activePrompt = {
          label: this.t('Cristais das Cidades', 'Town Crystals'),
          hint: this.t('[E] Erguer Cristais de Reputação', '[E] Levitate Reputation Crystals'),
          available: true,
        };
        return;
      }
      if (best.kind === 'water_well') {
        const bState = this.dragonflyCare.wellBucketState;
        let hint = locPrompt.hint;
        let available = true;
        if (bState === 'top_empty') {
          hint = this.t('[E] Descer balde no poço', '[E] Lower bucket into well');
        } else if (bState === 'bottom_water') {
          hint = this.t('[E] Subir balde cheio de água', '[E] Wind up filled water bucket');
        } else if (bState === 'top_full') {
          if (this.isHoldingWateringCan()) {
            const canFull = this.dragonflyCare.wateringCanWater >= MAX_WATERING_CAN_WATER;
            hint = canFull
              ? this.t(
                  `Regador já cheio (${MAX_WATERING_CAN_WATER}/${MAX_WATERING_CAN_WATER})`,
                  `Watering Can already full (${MAX_WATERING_CAN_WATER}/${MAX_WATERING_CAN_WATER})`
                )
              : this.t(
                  `[E] Encher Regador (${this.dragonflyCare.wateringCanWater}/${MAX_WATERING_CAN_WATER})`,
                  `[E] Refill Watering Can (${this.dragonflyCare.wateringCanWater}/${MAX_WATERING_CAN_WATER})`
                );
            available = !canFull;
          } else {
            hint = this.t(
              '[E] BALDE COM ÁGUA',
              '[E] Water Bucket'
            );
          }
        } else if (bState === 'in_hand_full') {
          hint = this.t(
            '[E] Colocar balde cheio de volta no poço',
            '[E] Place full bucket back on well'
          );
        } else {
          hint = this.t(
            '[E] Devolver balde vazio ao poço',
            '[E] Return empty bucket to well'
          );
        }
        this.activePrompt = {
          label: locPrompt.label,
          hint,
          available,
        };
        return;
      }
      if (best.kind === 'dragonfly') {
        const touchMode = this.getActiveControlMode() === 'touch';
        if (!canPlayerUseMount('dragonfly', this.remoteCurrentState?.mountKind)) {
          this.activePrompt = {
            label: this.t('Libélula Gigante', 'Giant Dragonfly'),
            hint: this.t('Em uso pelo outro jogador', 'In use by other player'),
            available: false,
          };
          return;
        }
        this.activePrompt = getDragonflyInteractionPrompt(this.dragonflyCare, lang, touchMode);
        return;
      }
      if (best.kind === 'giant_frog') {
        const inUse = !canPlayerUseMount('giant_frog', this.remoteCurrentState?.mountKind);
        this.activePrompt = {
          label: this.t('Sapo Gigante', 'Giant Frog'),
          hint: inUse
            ? this.t('Em uso pelo outro jogador', 'In use by other player')
            : this.getActiveControlMode() === 'touch'
            ? this.t('Toque para montar', 'Tap to ride')
            : this.t('[E] MONTAR', '[E] RIDE'),
          available: !inUse,
        };
        return;
      }
      if (best.kind === 'frog_plush') {
        this.activePrompt = {
          label: this.t('Pelúcia de Sapo', 'Frog Plushie'),
          hint:
            this.getActiveControlMode() === 'touch'
              ? this.t('Toque para apertar pelúcia', 'Tap to squeeze plushie')
              : this.t('[E] Apertar Pelúcia', '[E] Squeeze Plushie'),
          available: true,
        };
        return;
      }
      if (best.kind === 'forest_stick') {
        const carried = this.cabinFireState.sticksCarried;
        this.activePrompt = {
          label: locPrompt.label,
          hint:
            carried < MAX_CARRIED_STICKS
              ? this.t(
                  `[E] GRAVETO (${carried}/${MAX_CARRIED_STICKS})`,
                  `[E] Firewood Stick (${carried}/${MAX_CARRIED_STICKS})`
                )
              : this.t(
                  `Mãos Cheias (${carried}/${MAX_CARRIED_STICKS})`,
                  `Hands Full (${carried}/${MAX_CARRIED_STICKS})`
                ),
          available: carried < MAX_CARRIED_STICKS,
        };
        return;
      }
      if (best.kind === 'wood_shed') {
        const { sticksCarried, shedSticks } = this.cabinFireState;
        const label = this.t(
          `Armazém de Madeira (${shedSticks}/${MAX_WOOD_SHED_STICKS})`,
          `Wood Shed (${shedSticks}/${MAX_WOOD_SHED_STICKS})`
        );
        if (sticksCarried > 0) {
          this.activePrompt = {
            label,
            hint:
              shedSticks < MAX_WOOD_SHED_STICKS
                ? this.t(
                    `[E] Guardar Gravetos (${sticksCarried})${shedSticks > 0 ? ' · [F] GRAVETO' : ''}`,
                    `[E] Store Sticks (${sticksCarried})${shedSticks > 0 ? ' · [F] Firewood Stick' : ''}`
                  )
                : this.t(
                    `Armazém Cheio · [F] GRAVETO`,
                    `Wood Shed Full · [F] Firewood Stick`
                  ),
            available: shedSticks < MAX_WOOD_SHED_STICKS,
          };
        } else {
          this.activePrompt = {
            label,
            hint:
              shedSticks > 0
                ? this.t('[E] GRAVETO', '[E] Firewood Stick')
                : this.t('Armazém de Madeira (Vazio)', 'Wood Shed (Empty)'),
            available: shedSticks > 0,
          };
        }
        return;
      }
      if (best.kind === 'cabin_hearth') {
        const lit = isCabinHearthLit(this.cabinFireState);
        const hasSticks =
          this.cabinFireState.sticksCarried > 0 || this.cabinFireState.shedSticks > 0;
        const label = lit
          ? this.t(
              `Lareira (${Math.ceil(this.cabinFireState.hearthFuel)}/${MAX_HEARTH_FUEL})`,
              `Cabin Hearth (${Math.ceil(this.cabinFireState.hearthFuel)}/${MAX_HEARTH_FUEL})`
            )
          : this.t('Lareira (Apagada)', 'Cabin Hearth (Out)');
        const canFeed = hasSticks && (!lit || this.cabinFireState.hearthFuel < MAX_HEARTH_FUEL - 0.05);
        this.activePrompt = {
          label,
          hint: !hasSticks
            ? this.t('Lareira · Sem Gravetos', 'Cabin Hearth · No Sticks')
            : !lit
            ? this.t('[E] Acender Lareira', '[E] Light Hearth')
            : this.cabinFireState.hearthFuel >= MAX_HEARTH_FUEL - 0.05
            ? this.t('Lareira (Cheia)', 'Cabin Hearth (Full)')
            : this.t('[E] Alimentar Lareira', '[E] Feed Hearth'),
          available: canFeed,
        };
        return;
      }
      if (best.kind === 'signpost') {
        this.activePrompt = {
          label: locPrompt.label,
          hint: this.getSignpostHintForCurrentViewer(best, locPrompt.hint),
          available: true,
        };
        return;
      }
      this.activePrompt = {
        label: locPrompt.label,
        hint: locPrompt.hint,
        available: true,
      };
    } else if (
      this.isPartnerWithinGiveRange() &&
      ((this.leftHandItem === 'ingredient' && this.equippedIngredientId) ||
        (this.leftHandItem === 'potion' && this.equippedPotionId))
    ) {
      this.activePrompt = {
        label: this.t('Parceiro Co-op', 'Co-op Partner'),
        hint: this.t('[E] Passar item ao parceiro', '[E] Give item to partner'),
        available: true,
      };
    } else {
      this.activePrompt = null;
    }
  }

  private getSignpostHintForCurrentViewer(item: InteractableInfo, fallbackHint: string): string {
    const sp = this.world.signposts.find((s) => s.id === item.id);
    if (!sp) return fallbackHint;
    const side = resolveCrossroadsSignSideForViewer(sp, this.body.x, this.body.z);
    return side === 'return' ? sp.returnHint : sp.outboundHint;
  }

  private canReturnWateringCanAtSpot(): boolean {
    if (!this.hasWateringCan || this.body.isMounted) return false;
    if (this.activeInteractable?.kind === 'watering_can') return true;
    const spot = this.world.interactables.find((it) => it.kind === 'watering_can');
    if (!spot) return false;
    return Math.hypot(this.body.x - spot.x, this.body.z - spot.z) <= spot.radius;
  }

  private toggleWateringCanAtSpot() {
    if (!this.hasWateringCan && this.blockIfCarryingWellBucket()) return;
    const res = interactWateringCanSpot(this.hasWateringCan, this.settings.language);
    this.hasWateringCan = res.hasWateringCan;
    if (this.hasWateringCan) {
      this.leftHandItem = 'watering_can';
      this.equippedPotionId = null;
      this.equippedIngredientId = null;
      this.wateringAnimTimer = 0;
    } else if (this.leftHandItem === 'watering_can') {
      this.leftHandItem = 'none';
      this.wateringAnimTimer = 0;
    }
    this.syncAllGardenVisuals();
    if (this.hasWateringCan) {
      this.audio.playItemCollect('tool');
    } else {
      this.audio.playInteract();
    }
    this.emitHud();
  }

  private returnWateringCan() {
    if (!this.hasWateringCan) return;
    const res = interactWateringCanSpot(true, this.settings.language);
    this.hasWateringCan = res.hasWateringCan;
    if (this.leftHandItem === 'watering_can') {
      this.leftHandItem = 'none';
      this.wateringAnimTimer = 0;
    }
    this.syncAllGardenVisuals();
    this.audio.playInteract();
    this.emitHud();
  }

  // Efeitos de coleta de arbustos com frutinhas, árvores frutíferas e frutas caídas
  private collectBerryBush(bushIndex: number) {
    const bush = this.world.berryBushes[bushIndex];
    if (!bush || this.berryCooldowns.has(bushIndex)) return;
    this.berryCooldowns.set(bushIndex, 45);
    this.world.syncBerryBushVisual(bushIndex, 0);
    this.health = Math.min(this.maxHealth, this.health + 6);

    const gy = groundHeightAt(bush.x, bush.z);
    this.world.spawnNatureBurst(bush.x, gy + 0.6, bush.z, bush.berryColorHex);
    this.audio.playBerryHarvest();
    this.addIngredientClamped('frutinha_arbusto', 1);

    if (bush.berryType === 'swift') {
      this.berrySpeedTimer = 8;
    } else if (bush.berryType === 'vitality') {
      this.berryRegenTimer = 6;
    } else {
      this.berryJumpTimer = 10;
    }
    this.emitHud();
  }

  private shakeFruitTree(treeIndex: number) {
    const tree = this.world.fruitTrees[treeIndex];
    if (!tree || this.fruitTreeCooldowns.has(treeIndex)) return;
    this.fruitTreeCooldowns.set(treeIndex, 90);
    this.world.syncFruitTreeVisual(treeIndex, 0);
    this.world.spawnFallenFruits(treeIndex, 3);
    this.audio.playTreeShakeFruit();
    this.trauma = Math.min(1, this.trauma + 0.08);
    this.emitHud();
  }

  private pickupFallenFruit(slotId: string) {
    const collected = this.world.collectFallenFruit(slotId);
    if (!collected) return;
    this.health = Math.min(this.maxHealth, this.health + 12);
    this.stamina = Math.min(this.maxStamina, this.stamina + 25);
    if (this.stamina >= 15) {
      this.body.staminaExhausted = false;
    }
    this.barkCoins += 2;
    const burstColor =
      collected.fruitType === 'apple'
        ? 0xe84343
        : collected.fruitType === 'plum'
        ? 0x9c59d1
        : 0xf5c842;
    this.world.spawnNatureBurst(collected.x, collected.y + 0.2, collected.z, burstColor);
    this.audio.playBerryHarvest();
    this.addIngredientClamped('fruta_silvestre', 1);
    this.emitHud();
  }

  private updateNatureCooldownsAndWalkCollect(dt: number) {
    // Recarga gradual das frutinhas nos arbustos (45s) e frutos nas copas (90s)
    if (this.berryCooldowns.size > 0) {
      for (const [idx, rem] of this.berryCooldowns) {
        const next = rem - dt;
        if (next <= 0) {
          this.berryCooldowns.delete(idx);
          this.world.syncBerryBushVisual(idx, 1);
        } else {
          this.berryCooldowns.set(idx, next);
          if (next < 4) {
            this.world.syncBerryBushVisual(idx, 1 - next / 4);
          }
        }
      }
    }
    if (this.fruitTreeCooldowns.size > 0) {
      for (const [idx, rem] of this.fruitTreeCooldowns) {
        const next = rem - dt;
        if (next <= 0) {
          this.fruitTreeCooldowns.delete(idx);
          this.world.syncFruitTreeVisual(idx, 1);
        } else {
          this.fruitTreeCooldowns.set(idx, next);
          if (next < 6) {
            this.world.syncFruitTreeVisual(idx, 1 - next / 6);
          }
        }
      }
    }

    // Coleta automática ao passar por arbustos maduros ou frutas caídas a pé
    if (!this.body.isMounted && !this.wakeCutscene.active) {
      for (let i = 0; i < this.world.berryBushes.length; i++) {
        if (this.berryCooldowns.has(i)) continue;
        const bb = this.world.berryBushes[i];
        const dx = this.body.x - bb.x;
        const dz = this.body.z - bb.z;
        if (dx * dx + dz * dz < 0.95 * 0.95) {
          this.collectBerryBush(i);
          break;
        }
      }
      for (let i = 0; i < this.world.fallenFruitSlots.length; i++) {
        const slot = this.world.fallenFruitSlots[i];
        if (!slot.active) continue;
        const dx = this.body.x - slot.x;
        const dz = this.body.z - slot.z;
        if (dx * dx + dz * dz < 1.05 * 1.05 && Math.abs(this.body.y - slot.y) < 1.5) {
          this.pickupFallenFruit(slot.id);
          break;
        }
      }
    }
  }

  private isInteractableSkipped(item: InteractableInfo): boolean {
    if (item.kind === 'delivery_box') {
      const order = this.getOrderForDeliveryInteractable(item.id);
      if (!order || order.delivered) return true;
    }
    if (item.kind === 'wild_plant') {
      const wp = this.world.wildPlants.get(item.id);
      if (!wp || wp.harvested) return true;
    }
    if (item.kind === 'critter') {
      const crit = this.world.critters.find((c) => c.id === item.id);
      if (!crit || crit.captured || crit.cooldown > 0) return true;
    }
    if (item.kind === 'bat') {
      const bat = this.world.bats.find((b) => b.id === item.id);
      if (!bat || bat.captured || bat.cooldown > 0) return true;
    }
    if (item.kind === 'berry_bush') {
      const idx = this.world.berryBushes.findIndex((b) => b.id === item.id);
      if (idx < 0 || this.berryCooldowns.has(idx)) return true;
    }
    if (item.kind === 'fruit_tree') {
      if (this.body.isMounted) return true;
      const idx = this.world.fruitTrees.findIndex((t) => t.id === item.id);
      if (idx < 0 || this.fruitTreeCooldowns.has(idx)) return true;
    }
    if (item.kind === 'fallen_fruit') {
      const slot = this.world.fallenFruitSlots.find((s) => s.id === item.id);
      if (!slot || !slot.active) return true;
    }
    if (item.kind === 'forest_stick') {
      if (this.body.isMounted || this.cabinFireState.harvestedStickIds.includes(item.id)) {
        return true;
      }
    }
    if ((item.kind === 'wood_shed' || item.kind === 'cabin_hearth') && this.body.isMounted) {
      return true;
    }
    if (item.kind === 'dragonfly' && this.body.isMounted) return true;
    if (item.kind === 'giant_frog' && (this.body.isMounted || !this.world.giantFrog.group.visible)) {
      return true;
    }
    if (item.kind === 'dragonfly_plush' && this.body.isMounted) return true;
    if (item.kind === 'frog_plush' && (this.body.isMounted || !isCoopWorldModeActive(this.coopStatus.phase))) {
      return true;
    }
    if (item.kind === 'cabin_door' && this.body.isMounted) return true;
    if (item.kind === 'campfire' && this.body.isMounted) return true;
    if (item.kind === 'polaroid_camera' && this.hasPolaroidCamera) return true;
    if (item.kind === 'study_desk' && this.hasBestiaryKit) return true;
    if (item.kind === 'recipe_book' && this.hasRecipeBook) return true;
    if (item.kind === 'dropped_parcel' && !this.droppedBoxTownId) return true;
    return false;
  }

  private toggleCabinCentralLamp() {
    this.cabinLampOn = !this.cabinLampOn;
    this.world.cabinDecor.triggerLampPull();
    this.audio.playLampCordPull(this.cabinLampOn);
    this.coopManager?.sendActionEvent('toggle_lamp', undefined, this.cabinLampOn);
    this.emitHud();
  }

  private toggleCabinCurtain(windowId: string) {
    const isOpen = this.world.cabinDecor.toggleWindowCurtain(windowId);
    if (isOpen === null) return;
    this.audio.playCurtainSlide(isOpen);
    this.coopManager?.sendActionEvent('toggle_curtain', windowId, isOpen);
    this.emitHud();
  }

  private toggleCabinDoor() {
    const isOpen = this.world.cabinDecor.toggleDoor();
    syncCabinDoorCollider(
      this.cabinDoorCollider,
      this.world.cabinDecor.getDoorOpenProgress()
    );
    this.audio.playCabinDoorToggle(isOpen);
    this.coopManager?.sendActionEvent('toggle_door', undefined, isOpen);
    if (
      isOpen &&
      canTriggerBreathRevelation({
        completedDeliveriesCount: this.completedDeliveriesCount,
        alreadySeen: this.hasSeenNarrative('breath_revelation'),
        tracker: this.hardNightTracker,
        healthRatio: this.health / Math.max(1, this.maxHealth),
        staminaRatio: this.stamina / Math.max(1, this.maxStamina),
        oilRatio: this.lanternOil / Math.max(1, this.maxLanternOil),
        openingDoorFromOutside: this.body.z > CABIN_CENTER.z + 3.55,
      })
    ) {
      this.triggerNarrativeCutscene('breath_revelation');
    }
    this.emitHud();
  }

  private squeezeDragonflyPlush() {
    const count = this.world.cabinDecor.triggerPlushSqueeze();
    const plushInfo = this.world.interactables.find((it) => it.id === 'dragonfly_plush');
    const px = plushInfo ? plushInfo.x : CABIN_CENTER.x - 2.06;
    const py = plushInfo
      ? plushInfo.y
      : groundHeightAt(CABIN_CENTER.x, CABIN_CENTER.z) + 1.01;
    const pz = plushInfo ? plushInfo.z : CABIN_CENTER.z + 1.56;
    this.audio.playPlushSqueeze(count, px, py, pz);
    this.coopManager?.sendActionEvent('squeeze_dragonfly_plush');
  }

  private petDragonfly() {
    if (this.body.isMounted) return;
    this.dragonflyPetAnimTimer = 0.75;
    this.dragonflyPetCount += 1;
    this.world.triggerDragonflyPetVisual();
    this.coopManager?.sendActionEvent('pet_dragonfly');
    this.audio.playDragonflyPet(
      this.dragonflyPetCount,
      this.world.dragonflyGroup.position.x,
      this.world.dragonflyGroup.position.y,
      this.world.dragonflyGroup.position.z
    );
    const thirsty = !canDragonflySprint(this.dragonflyCare);
    if (thirsty) {
      this.showToast(
        this.t(
          'A libélula está com sede e precisa de água do poço!',
          'The dragonfly is thirsty and needs fresh well water!'
        )
      );
    }
  }

  private tryDirectTapOnCabinProp(clientX: number, clientY: number) {
    if (this.body.isMounted) return;
    const insideCabin = this.isCameraInsideCabin();
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    this._tapNdc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    const thirdPersonActive = this.isThirdPersonCameraActive();
    this._rayEyeOrigin.set(this.body.x, this.getPlayerEyeReachHeight(), this.body.z);
    const camToEyeDist = thirdPersonActive
      ? this._rayEyeOrigin.distanceTo(this.camera.position)
      : 0;
    this.raycaster.setFromCamera(this._tapNdc, this.camera);
    this.raycaster.far = camToEyeDist + 3.6;
    const hits = this.raycaster.intersectObjects(this.world.interactableTargets, true);
    const nearestOccluderDist =
      hits.length > 0
        ? this.getCurrentRayOccluderDistance(
            this.body.x,
            this.body.z,
            thirdPersonActive ? Math.max(0, camToEyeDist - 0.15) : 0
          )
        : Infinity;
    for (const hit of hits) {
      if (hit.distance > nearestOccluderDist + 0.02) break;
      const reachDist = thirdPersonActive
        ? this._rayEyeOrigin.distanceTo(hit.point)
        : hit.distance;
      const id = hit.object.userData.interactableId as string | undefined;
      if (!id) continue;
      if (!canDirectTapCabinProp(id)) {
        break;
      }
      if (id === 'dragonfly') {
        if (!isDirectInteractableHitValid(reachDist, 3.4, Infinity)) break;
        this.petDragonfly();
        return;
      }
      if (id === 'cabin_door') {
        if (!isDirectInteractableHitValid(reachDist, 2.45, Infinity)) break;
        this.toggleCabinDoor();
        return;
      }
      if (!insideCabin) break;
      if (id.startsWith('order_board_slip_')) {
        if (!isDirectInteractableHitValid(reachDist, 2.55, Infinity)) break;
        const slotIdx = hit.object.userData.orderBoardSlotIndex as number | undefined;
        if (slotIdx !== undefined && this.getVisibleOrderForBoardSlot(slotIdx)) {
          this.openOrderBoardSlip(slotIdx);
          return;
        }
        continue;
      }
      if (id === 'order_board_frame') {
        return;
      }
      if (id === 'cabin_polaroid_camera' && !this.hasPolaroidCamera) {
        if (!isDirectInteractableHitValid(reachDist, 2.35, Infinity)) break;
        this.collectPolaroidCamera();
        return;
      }
      if (id === 'cabin_study_desk' && !this.hasBestiaryKit) {
        if (!isDirectInteractableHitValid(reachDist, 2.35, Infinity)) break;
        if (!this.hasRecipeBook) {
          return;
        }
        this.collectBestiaryBook();
        return;
      }
      if (id === 'photo_gallery_board') {
        if (!isDirectInteractableHitValid(reachDist, 2.55, Infinity)) break;
        const targetPinId = this.resolveGalleryPinIdAtWorldPoint(hit.point);
        this.inspectPhotoGalleryBoard(targetPinId);
        return;
      }
      if (
        (id.startsWith('potion_shelf_slot_') || id === 'potion_shelf_frame') &&
        this.isHoldingPolaroidFilm()
      ) {
        if (!isDirectInteractableHitValid(reachDist, 2.55, Infinity)) break;
        const slotIdx = hit.object.userData.shelfSlotIndex as number | undefined;
        if (id.startsWith('potion_shelf_slot_') && slotIdx !== undefined) {
          if (this.shelfSlots[slotIdx] === null) {
            this.placeHeldPolaroidFilmOnShelf(slotIdx);
          }
          return;
        }
        const preferredTier = hit.object.userData.shelfTier as number | undefined;
        const freeSlot = this.world.getNearestFreeShelfSlotForHit(
          hit.point,
          this.shelfSlots,
          preferredTier
        );
        this.placeHeldPolaroidFilmOnShelf(freeSlot !== null ? freeSlot : -1);
        return;
      }
      if (id === 'dragonfly_plush') {
        if (!isDirectInteractableHitValid(reachDist, 2.35, Infinity)) break;
        this.squeezeDragonflyPlush();
        return;
      }
      break;
    }
  }

  private resolvePolaroidFilmShelfSlotAtClientPoint(clientX: number, clientY: number): number | null {
    if (this.body.isMounted || !this.isCameraInsideCabin() || !this.isHoldingPolaroidFilm()) {
      return null;
    }
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    this._tapNdc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    const thirdPersonActive = this.isThirdPersonCameraActive();
    this._rayEyeOrigin.set(this.body.x, this.getPlayerEyeReachHeight(), this.body.z);
    const camToEyeDist = thirdPersonActive
      ? this._rayEyeOrigin.distanceTo(this.camera.position)
      : 0;
    this.raycaster.setFromCamera(this._tapNdc, this.camera);
    this.raycaster.far = camToEyeDist + 2.6;
    const hits = this.raycaster.intersectObjects(this.world.interactableTargets, true);
    const nearestOccluderDist =
      hits.length > 0
        ? this.getCurrentRayOccluderDistance(
            this.body.x,
            this.body.z,
            thirdPersonActive ? Math.max(0, camToEyeDist - 0.15) : 0
          )
        : Infinity;
    for (const hit of hits) {
      if (hit.distance > nearestOccluderDist + 0.02) return null;
      const reachDist = thirdPersonActive
        ? this._rayEyeOrigin.distanceTo(hit.point)
        : hit.distance;
      if (!isDirectInteractableHitValid(reachDist, 2.55, Infinity)) return null;
      const id = hit.object.userData.interactableId as string | undefined;
      if (!id) continue;
      if (id.startsWith('potion_shelf_slot_') || id === 'potion_shelf_frame') {
        const slotIdx = hit.object.userData.shelfSlotIndex as number | undefined;
        if (id.startsWith('potion_shelf_slot_') && slotIdx !== undefined) {
          return this.shelfSlots[slotIdx] === null ? slotIdx : null;
        }
        const preferredTier = hit.object.userData.shelfTier as number | undefined;
        const freeSlot = this.world.getNearestFreeShelfSlotForHit(
          hit.point,
          this.shelfSlots,
          preferredTier
        );
        return freeSlot !== null ? freeSlot : -1;
      }
      return null;
    }
    return null;
  }

  private placeHeldPolaroidFilmOnShelf(explicitSlotIndex?: number): boolean {
    if (!this.isHoldingPolaroidFilm() || this.body.isMounted) return false;
    const slotIndex =
      explicitSlotIndex !== undefined
        ? explicitSlotIndex
        : this.activeShelfTarget?.kind === 'place' && this.activeShelfTarget.item === 'polaroid_film'
        ? this.activeShelfTarget.slotIndex
        : -1;
    if (slotIndex < 0) {
      this.audio.playHurt();
      this.showToast(
        this.t(
          'A Estante da Cabana está cheia (15/15 espaços).',
          'The Cabin Shelf is full (15/15 slots).'
        )
      );
      return true;
    }
    const res = placePolaroidFilmInShelfSlot(
      slotIndex,
      this.consumables.polaroidFilmCartridges,
      this.shelfSlots,
      this.settings.language
    );
    if (!res.ok) {
      this.audio.playHurt();
      this.showToast(res.message);
      this.emitHud();
      return true;
    }
    this.consumables = {
      ...this.consumables,
      polaroidFilmCartridges: res.cartridges,
    };
    this.shelfSlots = res.shelfSlots;
    this.leftHandItem = 'none';
    this.equippedPotionId = null;
    this.equippedIngredientId = null;
    this.activeShelfTarget = null;
    this.highlightedShelfSlot = null;
    this.polaroidFilmHintText = null;
    this.polaroidFilmHintTimer = 0;
    this.world.syncPotionShelf(this.shelfSlots, null);
    this.syncBackpackContents();
    this.audio.playInteract();
    this.notifyProgressChanged(false);
    this.emitHud();
    return true;
  }

  private handleInteract() {
    const lang = this.settings.language;
    if (this.thiefStolenTownId !== null && this.activeEncounter) {
      const m = this.world.monsters[this.activeEncounter.monsterIdx];
      if (m && m.sim.archetype === 'parcel_thief' && m.sim.state === 'fleeing') {
        const dist = Math.hypot(m.sim.x - this.body.x, m.sim.z - this.body.z);
        if (dist <= 3.6 && this.isFacingMonster(m.sim.x, m.group.position.y + 0.9, m.sim.z, 0.72)) {
          this.completeThiefParcelRecovery(m);
          this.notifyProgressChanged(false);
          return;
        }
      }
    }

    if (this.activeInteractable?.kind === 'delivery_box') {
      const order = this.getOrderForDeliveryInteractable(this.activeInteractable.id);
      if (order && !order.delivered) {
        const isNight = isNightPeriod(this.hourFloat);
        const handParcel = this.getHandParcel();
        const hasMatchingBox = this.carriedParcels.some((p) => p.orderId === order.id);
        if (hasMatchingBox) {
          if (!isNight) {
            this.audio.playHurt();
            this.showToast(
              this.t(
                'As entregas nas cidades só podem ser concluídas à noite. Volte ao anoitecer!',
                'Town deliveries can only be completed at night. Return at dusk!'
              )
            );
            return;
          }
          this.deliverOrderBox(order);
          return;
        }
        const holdingWrongBox =
          !hasMatchingBox &&
          this.leftHandItem === 'parcel_box' &&
          handParcel !== null &&
          handParcel.orderId !== order.id;
        if (holdingWrongBox && isNight) {
          this.handleWrongDeliveryAttempt(order);
          return;
        }
        const lines = getRecipientDialogue(order, lang);
        this.openDialogue({
          kind: 'recipient',
          orderId: order.id,
          townName: getTownName(order.townId, lang, order.townName),
          recipientName: getRecipientName(order.recipient, lang),
          greeting: lines.greeting,
          deliveredLine: lines.deliveredLine,
        });
      }
      return;
    }

    if (this.activeInteractable?.kind === 'shop_counter' && this.activeInteractable.shopId) {
      const shop = SHOP_CATALOG[this.activeInteractable.shopId];
      if (shop) {
        const shopCopy = getShopCopy(shop.id, lang, {
          shopName: shop.name,
          keeperName: shop.keeperName,
          greeting: shop.greeting,
        });
        this.openDialogue({
          kind: 'shop',
          shopId: shop.id,
          townName: getTownName(shop.townId, lang, shop.townName),
          shopName: shopCopy.shopName,
          keeperName: shopCopy.keeperName,
          greeting: shopCopy.greeting,
        });
      }
      return;
    }

    if (this.body.isMounted) {
      if (!canSafelyDismount(this.body.x, this.body.y, this.body.z)) {
        const alt = Math.round(this.body.y - floorHeightAt(this.body.x, this.body.z));
        this.audio.playHurt();
        this.showToast(
          this.t(
            `Muito alto para desmontar (${alt}m)! Desça com [C / Ctrl] até perto do chão para pousar [E].`,
            `Too high to dismount (${alt}m)! Descend with [C / Ctrl] near the ground to land [E].`
          )
        );
        return;
      }
      this.dismountDragonfly();
      return;
    }

    if (this.activeOrderBoardTarget && !this.body.isMounted) {
      if (this.activeOrderBoardTarget.orderId && this.activeOrderBoardTarget.slotIndex >= 0) {
        this.openOrderBoardSlip(this.activeOrderBoardTarget.slotIndex);
      } else {
        this.audio.playTone(220, 0.05, 'triangle', 0.04);
      }
      return;
    }

    if (this.activeShelfTarget && !this.body.isMounted) {
      if (this.activeShelfTarget.kind === 'place') {
        const slotIndex = this.activeShelfTarget.slotIndex;
        if (slotIndex < 0) {
          this.audio.playHurt();
          this.showToast(
            this.t(
              'A Estante da Cabana está cheia (15/15 espaços).',
              'The Cabin Shelf is full (15/15 slots).'
            )
          );
          return;
        }
        if (this.activeShelfTarget.item === 'polaroid_film' && this.isHoldingPolaroidFilm()) {
          this.placeHeldPolaroidFilmOnShelf(slotIndex);
          return;
        }
        if (this.equippedPotionId) {
          const res = placePotionInShelfSlot(
            slotIndex,
            this.equippedPotionId,
            this.craftedPotions,
            this.shelfSlots,
            lang
          );
          if (!res.ok) {
            this.audio.playHurt();
            this.showToast(res.message);
            this.emitHud();
            return;
          }
          this.craftedPotions = res.craftedPotions;
          this.shelfSlots = res.shelfSlots;
          this.leftHandItem = 'none';
          this.equippedPotionId = null;
          this.activeShelfTarget = null;
          this.highlightedShelfSlot = null;
          this.world.syncPotionShelf(this.shelfSlots, null);
          this.syncBackpackContents();
          this.audio.playInteract();
          this.notifyProgressChanged(false);
          this.emitHud();
          return;
        }
      }

      if (this.activeShelfTarget.kind === 'take') {
        if (this.activeShelfTarget.item === 'polaroid_film') {
          const res = takePolaroidFilmFromShelfSlot(
            this.activeShelfTarget.slotIndex,
            this.consumables.polaroidFilmCartridges,
            MAX_POLAROID_FILM_CARTRIDGES,
            this.shelfSlots,
            lang
          );
          if (!res.ok) {
            this.audio.playHurt();
            this.showToast(res.message);
            this.emitHud();
            return;
          }
          this.consumables = {
            ...this.consumables,
            polaroidFilmCartridges: res.cartridges,
          };
          this.shelfSlots = res.shelfSlots;
          this.leftHandItem = 'polaroid_film';
          this.equippedPotionId = null;
          this.equippedIngredientId = null;
          this.activeShelfTarget = null;
          this.highlightedShelfSlot = null;
          this.world.syncPotionShelf(this.shelfSlots, null);
          this.syncBackpackContents();
          this.audio.playItemCollect('tool');
          this.showPolaroidFilmHintOnce();
          this.notifyProgressChanged(false);
          this.emitHud();
          return;
        }
        const res = takePotionFromShelfSlot(
          this.activeShelfTarget.slotIndex,
          this.craftedPotions,
          this.shelfSlots,
          lang
        );
        if (!res.ok || !res.potionId) {
          this.audio.playHurt();
          this.showToast(res.message);
          this.emitHud();
          return;
        }
        this.craftedPotions = res.craftedPotions;
        this.shelfSlots = res.shelfSlots;
        this.leftHandItem = 'potion';
        this.equippedPotionId = res.potionId;
        this.activeShelfTarget = null;
        this.highlightedShelfSlot = null;
        this.world.syncPotionShelf(this.shelfSlots, null);
        this.syncBackpackContents();
        this.audio.playItemCollect('tool');
        this.notifyProgressChanged(false);
        this.emitHud();
        return;
      }
    }

    if (!this.activeInteractable) {
      this.tryGiveHeldItemToPartner();
      return;
    }
    const item = this.activeInteractable;

    switch (item.kind) {
      case 'watering_can': {
        this.toggleWateringCanAtSpot();
        break;
      }
      case 'polaroid_camera': {
        this.collectPolaroidCamera();
        break;
      }
      case 'study_desk': {
        if (!this.hasRecipeBook) {
          this.collectRecipeBook();
        } else {
          this.collectBestiaryBook();
        }
        break;
      }
      case 'recipe_book': {
        this.collectRecipeBook();
        break;
      }
      case 'photo_gallery': {
        this.inspectPhotoGalleryBoard(this.aimedGalleryPinId);
        break;
      }
      case 'coat_rack':
      case 'mushroom_coat_rack': {
        const target = item.kind === 'mushroom_coat_rack' ? 'mushroom_coat' : 'raincoat';
        const res = interactCoatRackGarment(
          {
            hasRaincoat: this.hasRaincoat,
            wearingRaincoat: this.wearingRaincoat,
            hasMushroomCoat: this.hasMushroomCoat,
            wearingMushroomCoat: this.wearingMushroomCoat,
          },
          target,
          lang
        );
        this.hasRaincoat = res.hasRaincoat;
        this.wearingRaincoat = res.wearingRaincoat;
        this.hasMushroomCoat = res.hasMushroomCoat;
        this.wearingMushroomCoat = res.wearingMushroomCoat;
        this.world.syncRaincoatRack(res.rackHasRaincoat);
        this.world.syncMushroomCoatRack(res.rackHasMushroomCoat);
        this.world.triggerCoatRackFeedback(target, res.action === 'hung_up' ? 'hang' : 'equip');
        if (res.swappedOut) {
          this.world.triggerCoatRackFeedback(res.swappedOut, 'hang');
        }
        this.coatEquipAnimTimer =
          res.wearingRaincoat || res.wearingMushroomCoat ? COAT_EQUIP_ANIM_DURATION : 0;
        this.protagonist.syncEquipment(this.wearingRaincoat, this.wearingMushroomCoat);
        this.persistRaincoatState();
        this.persistMushroomCoatState();
        this.syncBackpackContents();
        this.emitHud();
        if (res.action === 'equipped' || res.action === 'swapped') {
          this.audio.playRaincoatToggle(true);
        } else if (res.action === 'picked_up') {
          this.audio.playItemCollect('tool');
        } else {
          this.audio.playRaincoatToggle(false);
        }
        if (target === 'mushroom_coat' || res.action === 'swapped') {
          this.showToast(res.message);
        }
        break;
      }
      case 'lamp_cord': {
        this.toggleCabinCentralLamp();
        break;
      }
      case 'window_curtain': {
        this.toggleCabinCurtain(item.id);
        break;
      }
      case 'cabin_door': {
        this.toggleCabinDoor();
        break;
      }
      case 'dragonfly_plush': {
        this.squeezeDragonflyPlush();
        break;
      }
      case 'frog_plush': {
        this.world.cabinDecor.triggerFrogPlushSqueeze();
        this.frogPlushSqueezeCount += 1;
        this.audio.playPlushSqueeze(
          this.frogPlushSqueezeCount,
          CABIN_CENTER.x - 2.06,
          groundHeightAt(CABIN_CENTER.x, CABIN_CENTER.z) + 2.24,
          CABIN_CENTER.z + 1.62
        );
        this.coopManager?.sendActionEvent('squeeze_frog_plush');
        break;
      }
      case 'town_crystals': {
        this.openTownCrystalsInspect();
        break;
      }
      case 'cabin_mirror': {
        this.openMirrorInspect();
        break;
      }
      case 'coop_radio': {
        void this.toggleCoopRadioPickup();
        break;
      }
      case 'campfire': {
        this.coldImmunityTimer = Math.max(
          this.coldImmunityTimer,
          CAMPFIRE_INTERACT_IMMUNITY_DURATION
        );
        if (!this.coldState.pendingCold) {
          this.coldState.exposure = 0;
        }
        this.soakedIntensity = 0;
        this.stamina = Math.min(this.maxStamina, this.stamina + 24);
        this.body.staminaExhausted = false;
        this.persistColdState();
        this.campfireToastCooldown = 8;
        this.audio.playCampfireWarmthBoost();
        break;
      }
      case 'wild_plant': {
        const wp = this.world.wildPlants.get(item.id);
        if (!wp || wp.harvested) return;
        const added = this.addIngredientClamped(wp.ingredientId, 1);
        if (added <= 0) {
          this.audio.playHurt();
          this.showToast(
            this.t(
              `Bolsa de ingredientes cheia (${this.getTotalIngredients()}/${this.maxIngredients})! Amplie no Armazém de Bolsos.`,
              `Ingredient pouch full (${this.getTotalIngredients()}/${this.maxIngredients})! Upgrade at Pocket Warehouse.`
            )
          );
          break;
        }
        wp.harvested = true;
        wp.group.visible = false;
        if ((PLANT_IDS as readonly string[]).includes(wp.ingredientId)) {
          this.seeds[wp.ingredientId as PlantIngredientId] += 1;
        }
        this.stamina = Math.max(0, this.stamina - 6);
        if (this.stamina <= 0) {
          this.body.staminaExhausted = true;
        }
        this.audio.playPlantHarvest();
        break;
      }
      case 'plant_bed': {
        const bed = this.gardenBeds.find((b) => b.id === item.id);
        if (!bed) return;
        // [Canteiros Progressivos 2 -> 6] Desbloqueia canteiros progressivamente (6º = 500 moedas)
        if (!isGardenBedUnlocked(bed)) {
          const unlockRes = purchaseGardenBedUnlock(this.gardenBeds, bed.id, this.barkCoins, lang);
          if (unlockRes.ok) {
            this.barkCoins = unlockRes.nextBarkCoins;
            this.tutorialProgress.flags.plantedOrWateredBed = true;
            this.audio.playDelivery();
            this.syncAllGardenVisuals();
            this.notifyProgressChanged(false);
            this.emitHud();
          } else {
            this.audio.playHurt();
            this.showToast(unlockRes.message);
          }
          break;
        }
        if (bed.stage === 'ready') {
          if (this.getTotalIngredients() >= this.maxIngredients) {
            this.audio.playHurt();
            this.showToast(
              this.t(
                `Bolsa de ingredientes cheia (${this.getTotalIngredients()}/${this.maxIngredients})! Misture no Caldeirão ou amplie no Armazém de Bolsos.`,
                `Ingredient pouch full (${this.getTotalIngredients()}/${this.maxIngredients})! Brew in the Cauldron or upgrade at Pocket Warehouse.`
              )
            );
            break;
          }
          const res = harvestGardenBed(bed, lang);
          if (res.ok && res.ingredientId) {
            const added = this.addIngredientClamped(res.ingredientId, 2);
            this.recordAchievementUpdate((s) => {
              s.gardenHarvests += 1;
              return true;
            });
            this.syncAllGardenVisuals();
            this.audio.playPlantHarvest();
            if (added < 2) {
              this.showToast(
                this.t(
                  `${res.message} (+${added} couberam na bolsa)`,
                  `${res.message} (+${added} fit in pouch)`
                )
              );
            }
          }
        } else if (bed.stage === 'empty') {
          const totalSeeds = this.getTotalPlantableSeedsCount();
          if (totalSeeds <= 0) {
            this.showToast(
              this.t(
                'Canteiro vazio! Colete flores ou ervas na floresta para pegar mudas e plantar aqui.',
                'Empty bed! Harvest wild flowers or herbs in the woods to plant here.'
              )
            );
          } else {
            this.activeBedId = bed.id;
            this.openStationModal('plant_bed');
            return;
          }
        } else if (bed.stage === 'planted_dry') {
          const res = waterGardenBed(
            bed,
            this.hasWateringCan,
            lang,
            this.dragonflyCare.wateringCanWater
          );
          if (res.ok) {
            this.tutorialProgress.flags.plantedOrWateredBed = true;
            this.dragonflyCare = {
              ...this.dragonflyCare,
              wateringCanWater: Math.max(0, this.dragonflyCare.wateringCanWater - 1),
            };
            this.leftHandItem = 'watering_can';
            this.equippedPotionId = null;
            this.equippedIngredientId = null;
            this.wateringAnimTimer = WATERING_ANIM_DURATION;
            this.syncAllGardenVisuals();
            this.audio.playWateringPour();
            this.notifyProgressChanged(false);
            this.emitHud();
          } else {
            this.audio.playHurt();
            this.showToast(res.message);
          }
        }
        break;
      }
      case 'water_well': {
        const bState = this.dragonflyCare.wellBucketState;
        if (bState === 'top_empty') {
          const res = lowerWellBucket(this.dragonflyCare, lang);
          if (res.ok) {
            this.dragonflyCare = res.nextState;
            this.wellCrankAnimKind = 'lowering';
            this.wellCrankAnimTimer = this.wellCrankAnimDuration;
            this.world.syncWaterWell(this.dragonflyCare.wellBucketState, 'lowering', 0);
            this.audio.playWellCrank('down', item.x, item.y, item.z);
            this.audio.playWellWaterSplash(item.x, item.y - 0.5, item.z);
            this.notifyProgressChanged(false);
            this.emitHud();
          }
        } else if (bState === 'bottom_water') {
          const res = raiseWellBucket(this.dragonflyCare, lang);
          if (res.ok) {
            this.dragonflyCare = res.nextState;
            this.wellCrankAnimKind = 'raising';
            this.wellCrankAnimTimer = this.wellCrankAnimDuration;
            this.world.syncWaterWell(this.dragonflyCare.wellBucketState, 'raising', 0);
            this.audio.playWellCrank('up', item.x, item.y, item.z);
            this.notifyProgressChanged(false);
            this.emitHud();
          }
        } else if (bState === 'top_full' && this.isHoldingWateringCan()) {
          const res = refillWateringCanAtWell(
            this.dragonflyCare,
            this.hasWateringCan,
            true,
            lang
          );
          if (res.ok) {
            this.dragonflyCare = res.nextState;
            this.wateringAnimTimer = WATERING_ANIM_DURATION * 0.65;
            this.world.syncWaterWell(this.dragonflyCare.wellBucketState);
            this.audio.playWellWaterSplash(item.x, item.y, item.z);
            this.notifyProgressChanged(false);
            this.emitHud();
          } else {
            this.audio.playHurt();
            this.showToast(res.message);
          }
        } else if (bState === 'top_full') {
          if (this.isCarryingBox()) {
            this.audio.playHurt();
            this.showToast(
              this.t(
                'Guarde ou entregue a caixa antes de pegar o balde do poço!',
                'Put away or deliver the parcel box before picking up the well bucket!'
              )
            );
            break;
          }
          const res = takeFilledWellBucket(this.dragonflyCare, lang);
          if (res.ok) {
            this.dragonflyCare = res.nextState;
            this.leftHandItem = 'water_bucket';
            this.equippedPotionId = null;
            this.equippedIngredientId = null;
            this.wateringAnimTimer = 0;
            this.resetBestiaryBookState();
            this.resetRecipeBookState();
            this.world.syncWaterWell(this.dragonflyCare.wellBucketState);
            this.audio.playItemCollect('tool');
            this.notifyProgressChanged(false);
            this.emitHud();
          }
        } else if (isHoldingWellBucket(this.dragonflyCare)) {
          const res = returnBucketToWell(this.dragonflyCare, lang);
          if (res.ok) {
            this.dragonflyCare = res.nextState;
            if (this.leftHandItem === 'water_bucket') {
              this.leftHandItem = 'none';
            }
            this.world.syncWaterWell(this.dragonflyCare.wellBucketState);
            this.audio.playInteract();
            this.notifyProgressChanged(false);
            this.emitHud();
          }
        }
        break;
      }
      case 'bat': {
        const bat = this.world.bats.find((b) => b.id === item.id);
        if (!bat || bat.captured || bat.cooldown > 0) return;
        if (bat.scaredTimer > 0) {
          this.audio.playHurt();
          this.showToast(
            this.t(
              'O morcego se assustou! Agache com [Ctrl] para se aproximar em silêncio.',
              'The bat got startled! Crouch with [Ctrl] to approach quietly.'
            )
          );
          break;
        }
        const added = this.addIngredientClamped('asa_morcego', 1);
        if (added <= 0) {
          this.audio.playHurt();
          this.showToast(
            this.t(
              `Bolsa de ingredientes cheia (${this.getTotalIngredients()}/${this.maxIngredients})!`,
              `Ingredient pouch full (${this.getTotalIngredients()}/${this.maxIngredients})!`
            )
          );
          break;
        }
        bat.captured = true;
        bat.cooldown = 52;
        bat.group.visible = false;
        this.audio.playAnimalSound3D('bat', bat.x, bat.y, bat.z, {
          scared: false,
          indoors: false,
          pitchJitter: bat.pitchJitter,
        });
        this.audio.playPlantHarvest();
        this.emitHud();
        break;
      }
      case 'critter': {
        const crit = this.world.critters.find((c) => c.id === item.id);
        if (!crit || crit.captured || crit.cooldown > 0) return;
        if (crit.scaredTimer > 0) {
          this.audio.playHurt();
          this.showToast(
            crit.scareReason === 'approach'
              ? this.t(
                  'O animal se assustou! Agache usando [Ctrl] para se aproximar sem assustá-lo.',
                  'The animal got startled! Crouch using [Ctrl] to approach quietly.'
                )
              : crit.scareReason === 'sprint'
              ? this.t(
                  'O animal se assustou com sua corrida! Aguarde ou chegue agachado [Ctrl].',
                  'The animal was startled by running! Wait or approach crouched [Ctrl].'
                )
              : this.t(
                  'O animal se assustou com seu espirro! Aguarde ele se acalmar.',
                  'The animal got startled by your sneeze! Wait for it to calm down.'
                )
          );
          break;
        }
        const added = this.addIngredientClamped(crit.ingredientId, crit.amount);
        let gotBonus = false;
        if (crit.bonusSeed) {
          this.seeds[crit.bonusSeed] += 1;
          gotBonus = true;
        }
        if (crit.bonusLanternOil) {
          this.lanternOil = Math.min(this.maxLanternOil, this.lanternOil + crit.bonusLanternOil);
          this.emberAnnounced = false;
          gotBonus = true;
        }
        if (added <= 0 && !gotBonus) {
          this.audio.playHurt();
          this.showToast(
            this.t(
              `Bolsa de ingredientes cheia (${this.getTotalIngredients()}/${this.maxIngredients})!`,
              `Ingredient pouch full (${this.getTotalIngredients()}/${this.maxIngredients})!`
            )
          );
          break;
        }
        crit.captured = true;
        crit.cooldown = 32;
        crit.group.visible = false;
        this.recordAchievementUpdate((s) => {
          if (s.capturedSpecies.includes(crit.kind)) return false;
          s.capturedSpecies.push(crit.kind);
          return true;
        });
        this.audio.playAnimalCollectSound(
          crit.kind,
          crit.interactable.x,
          crit.interactable.y,
          crit.interactable.z,
          { pitchJitter: crit.vocalPitchJitter }
        );
        this.emitHud();
        break;
      }
      case 'berry_bush': {
        const bushIdx = this.world.berryBushes.findIndex((b) => b.id === item.id);
        if (bushIdx >= 0) {
          this.collectBerryBush(bushIdx);
        }
        return;
      }
      case 'fruit_tree': {
        const treeIdx = this.world.fruitTrees.findIndex((t) => t.id === item.id);
        if (treeIdx >= 0) {
          this.shakeFruitTree(treeIdx);
        }
        return;
      }
      case 'fallen_fruit': {
        this.pickupFallenFruit(item.id);
        return;
      }
      case 'order_board': {
        return;
      }
      case 'empty_flask_basket': {
        if (this.isHoldingEmptyFlask()) {
          break;
        }
        this.equipEmptyFlaskInHand();
        return;
      }
      case 'forest_stick': {
        const res = collectForestStick(this.cabinFireState, item.id, lang);
        if (res.ok) {
          this.cabinFireState = res.nextState;
          this.world.syncForestSticks(this.cabinFireState.harvestedStickIds);
          this.audio.playStickPickup();
        } else {
          this.audio.playHurt();
          this.showToast(res.message);
        }
        break;
      }
      case 'wood_shed': {
        if (this.cabinFireState.sticksCarried > 0) {
          const res = depositSticksToShed(this.cabinFireState, lang);
          if (res.ok) {
            this.cabinFireState = res.nextState;
            this.world.syncWoodShed(this.cabinFireState.shedSticks);
            this.audio.playWoodShedStore();
          } else {
            this.audio.playHurt();
            this.showToast(res.message);
          }
        } else {
          const res = withdrawStickFromShed(this.cabinFireState, 1, lang);
          if (res.ok) {
            this.cabinFireState = res.nextState;
            this.world.syncWoodShed(this.cabinFireState.shedSticks);
            this.audio.playStickPickup();
          } else {
            this.audio.playHurt();
            this.showToast(res.message);
          }
        }
        break;
      }
      case 'cabin_hearth': {
        const res = feedCabinHearth(this.cabinFireState, lang);
        if (res.ok) {
          this.cabinFireState = res.nextState;
          this.tutorialProgress.flags.tendedHearthOrWood = true;
          this.world.syncWoodShed(this.cabinFireState.shedSticks);
          this.syncCauldronVisuals();
          this.audio.playHearthStoke(res.relit);
        } else {
          if (isCabinHearthLit(this.cabinFireState) && this.cabinFireState.hearthFuel >= MAX_HEARTH_FUEL - 0.05) {
            this.tutorialProgress.flags.tendedHearthOrWood = true;
          }
          this.audio.playHurt();
          this.showToast(res.message);
        }
        break;
      }
      case 'cauldron': {
        const evalMix = evaluateCauldronMix(this.cauldronIngredients, lang);
        if (evalMix.state === 'spoiled') {
          this.emptyCauldron();
          return;
        }
        if (evalMix.state === 'ready' && this.isHoldingEmptyFlask()) {
          this.bottleReadyCauldron();
          return;
        }
        if (!canCauldronHeat(this.cabinFireState)) {
          this.audio.playColdCauldronClank();
          this.showToast(
            this.t(
              'O caldeirão está frio porque a fogueira apagou! Alimente a fogueira com gravetos para cozinhar poções.',
              'The cauldron is cold because the hearth is out! Feed sticks to the hearth to brew potions.'
            )
          );
          break;
        }
        if (
          this.isHoldingIngredient() &&
          this.equippedIngredientId &&
          this.cauldronIngredients.length < MAX_CAULDRON_INGREDIENTS
        ) {
          this.addIngredientToCauldron(this.equippedIngredientId);
          return;
        }
        if (evalMix.state === 'ready' && evalMix.craftResult) {
          this.audio.playHurt();
          this.showToast(
            this.t(
              `${evalMix.craftResult.title} está pronto! Pegue um Frasco Vazio no cesto [E] para engarrafar.`,
              `${evalMix.craftResult.title} is ready! Grab an Empty Flask from the basket [E] to bottle it.`
            )
          );
          break;
        }
        this.audio.playHurt();
        this.showToast(
          this.t(
            'Abra a Mochila [1] e equipe um ingrediente para jogar no caldeirão!',
            'Open your Backpack [1] and equip an ingredient to toss into the cauldron!'
          )
        );
        break;
      }
      case 'packing_station': {
        this.handlePackingBenchInteract();
        return;
      }
      case 'oil_barrel': {
        if (this.carryingPurchasedOilBarrel) {
          this.carryingPurchasedOilBarrel = false;
          this.cabinOilCharges = MAX_CABIN_OIL_CHARGES;
          this.world.dragonflyOilBarrelGroup.visible = false;
          this.world.oilLevelMesh.scale.y = 1;
          this.audio.playOilBarrelRefill();
          break;
        }
        if (this.cabinOilCharges <= 0) {
          this.audio.playHurt();
          this.showToast(
            this.t(
              'Barril vazio (0/10) — compre um Barril de Óleo nas cidades!',
              'Barrel empty (0/10) — buy an Oil Barrel at a town shop!'
            )
          );
          break;
        }
        const needsLanternOil = this.lanternOil < this.maxLanternOil - 0.5;
        const needsFlasks = this.oilFlasks < this.maxOilFlasks;
        if (!needsLanternOil && !needsFlasks) {
          this.audio.playTone(340, 0.06, 'sine', 0.045);
          break;
        }
        this.cabinOilCharges -= 1;
        this.lanternOil = this.maxLanternOil;
        this.emberAnnounced = false;
        this.oilFlasks = Math.min(this.maxOilFlasks, Math.max(2, this.oilFlasks + 1));
        this.world.oilLevelMesh.scale.y = Math.max(
          0.06,
          this.cabinOilCharges / MAX_CABIN_OIL_CHARGES
        );
        this.audio.playInteract();
        break;
      }
      case 'dragonfly': {
        if (isHoldingWellBucket(this.dragonflyCare)) {
          if (this.dragonflyCare.wellBucketState === 'in_hand_full') {
            const res = hydrateDragonflyWithBucket(this.dragonflyCare, lang);
            if (res.ok) {
              this.dragonflyCare = res.nextState;
              this.tutorialProgress.flags.usedWellOrHydrated = true;
              this.bucketPourAnimTimer = 0.7;
              this.dragonflyPetAnimTimer = 0.75;
              this.world.syncWaterWell(this.dragonflyCare.wellBucketState);
              this.world.triggerDragonflyDrinkVisual();
              this.audio.playDragonflyDrink(
                this.world.dragonflyGroup.position.x,
                this.world.dragonflyGroup.position.y,
                this.world.dragonflyGroup.position.z
              );
              this.notifyProgressChanged(false);
              this.emitHud();
            } else {
              this.audio.playHurt();
              this.showToast(res.message);
            }
          } else {
            this.audio.playHurt();
            this.showToast(
              this.t(
                'O balde está vazio — devolva-o ao poço antes de montar!',
                'The bucket is empty — return it to the well before mounting!'
              )
            );
          }
          break;
        }
        if (!canPlayerUseMount('dragonfly', this.remoteCurrentState?.mountKind)) {
          this.audio.playHurt();
          this.showToast(
            this.t(
              'A libélula já está sendo usada pelo outro jogador!',
              'The dragonfly is already ridden by the other player!'
            )
          );
          break;
        }
        this.crouchToggled = false;
        this.ctrlHeldToCrouch = false;
        this.ctrlConsumedUntoggle = false;
        this.activeMountKind = 'dragonfly';
        const mods = getDragonflyFlightModifiers(this.upgrades);
        sanitizeMountedTakeoffState(this.body, this.colliders, mods.takeoffBoost, mods.maxAltitude);
        this.takeoffGraceTimer = 1.65;
        this.dragonflyBankAngle = 0;
        this.activeInteractable = null;
        this.activePrompt = null;
        this.syncMountedDragonflyTransform();
        this.recordAchievementUpdate((s) => {
          if (s.flewDragonfly) return false;
          s.flewDragonfly = true;
          return true;
        });
        this.audio.playDragonflyTakeoff();
        break;
      }
      case 'giant_frog': {
        if (!canPlayerUseMount('giant_frog', this.remoteCurrentState?.mountKind)) {
          this.audio.playHurt();
          this.showToast(
            this.t(
              'O sapo gigante já está sendo usado pelo outro jogador!',
              'The giant frog is already ridden by the other player!'
            )
          );
          break;
        }
        this.crouchToggled = false;
        this.ctrlHeldToCrouch = false;
        this.ctrlConsumedUntoggle = false;
        this.activeMountKind = 'giant_frog';
        this.body.isMounted = true;
        this.body.x = this.world.giantFrog.group.position.x;
        this.body.y = floorHeightAt(this.body.x, this.world.giantFrog.group.position.z);
        this.body.z = this.world.giantFrog.group.position.z;
        this.body.vx = 0;
        this.body.vy = 0;
        this.body.vz = 0;
        this.body.grounded = true;
        this.activeInteractable = null;
        this.activePrompt = null;
        this.syncMountedGiantFrogTransform();
        this.audio.playJump();
        this.emitHud();
        break;
      }
      case 'signpost': {
        this.audio.playInteract();
        const locSign = getLocalizedInteractablePrompt(item, lang);
        const sideHint = this.getSignpostHintForCurrentViewer(item, locSign.hint);
        this.showToast(`${locSign.label}: ${sideHint}`);
        break;
      }
      case 'dropped_parcel': {
        if (!this.droppedBoxTownId && !this.droppedParcel) break;
        if (this.droppedParcel) {
          const slot = this.getHandParcel() ? ('rack' as const) : ('hand' as const);
          this.carriedParcels = [...this.carriedParcels, { ...this.droppedParcel, slot }];
          if (slot === 'hand') {
            this.leftHandItem = 'parcel_box';
            this.equippedPotionId = null;
            this.equippedIngredientId = null;
          }
        }
        this.droppedParcel = null;
        this.droppedBoxTownId = null;
        this.world.droppedParcelGroup.visible = false;
        this.syncActiveParcelVisual();
        this.audio.playItemCollect('parcel');
        break;
      }
      case 'bed': {
        const transition = computeBedTransition(this.hourFloat);
        this.stamina = this.maxStamina;
        this.body.staminaExhausted = false;
        if (transition.kind === 'to_night') {
          const restFire = advanceCabinFireNight(this.cabinFireState, HEARTH_REST_DUSK_FUEL_COST, 0);
          this.cabinFireState = restFire.nextState;
          this.syncCabinFireVisuals();
          this.hourFloat = transition.nextHourFloat;
          prepareWeatherForBedToNight(this.weatherState);
          this.pendingThunder = [];
          this.lightningTimer = 0;
          this.activeLightningFlash = 0;
          this.rainGeo.setDrawRange(0, 0);
          this.boltGeo.setDrawRange(0, 0);
          this.rainLines.visible = false;
          this.boltLines.visible = false;
          this.placeBodyBesideBed();
          this.camera.position.set(
            this.body.x,
            this.body.y + this.cabinFloorCamLift + PLAYER_EYE_HEIGHT,
            this.body.z
          );
          this.camera.rotation.set(this.body.pitch, this.body.yaw, 0, 'YXZ');
          this.camera.updateMatrixWorld();
          this.relocateCampfiresForNight();
          this.prevNightPeriodForCampfires = true;
          this.syncOrderBoardVisual();
          this.health = Math.min(this.maxHealth, this.health + 25);
          this.audio.playDelivery();
          if (this.coopManager?.isConnected()) {
            this.sendCoopWorldSync('sleep_to_night');
            this.coopManager.sendActionEvent('sleep_to_night');
          }
        } else {
          const deliveredCount = this.getDeliveredTodayCountForCurrentDay();
          const bonus = deliveredCount * 100 + Math.round(this.lanternOil * 0.5);
          this.score += bonus;
          const completedFirstDelivery =
            this.completedDeliveriesCount > 0 || deliveredCount > 0;
          if (!this.tutorialCompleted && (completedFirstDelivery || this.day >= TUTORIAL_MAX_DAYS)) {
            this.tutorialCompleted = true;
          }
          const rewardRes = grantTutorialDayReward({
            day: this.day,
            deliveredCountToday: deliveredCount,
            barkCoins: this.barkCoins,
            consumables: this.consumables,
            ingredients: this.ingredients,
            tutorialProgress: this.tutorialProgress,
            lang: this.settings.language,
            maxCartridges: MAX_POLAROID_FILM_CARTRIDGES,
          });
          if (rewardRes.granted) {
            this.barkCoins = rewardRes.barkCoins;
            this.consumables = rewardRes.consumables;
            this.ingredients = rewardRes.ingredients;
            this.tutorialProgress = rewardRes.tutorialProgress;
            this.tutorialRewardGranted = true;
            this.lastTutorialDayRewardText = rewardRes.rewardSummaryText;
          } else {
            this.tutorialRewardGranted = false;
            this.lastTutorialDayRewardText = null;
          }
          this.recordAchievementUpdate((s) => {
            s.daysCompleted += 1;
            return true;
          }, true);
          this.audio.playDelivery();
          this.endGame('day_complete');
        }
        this.notifyProgressChanged(false);
        this.emitHud(true);
        return;
      }
    }
    this.notifyProgressChanged(false);
    this.emitHud();
  }

  private openStationModal(station: ActiveStationModal) {
    this.activeStation = station;
    this.keysHeld.clear();
    this.isDraggingLook = false;
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
    const hasOrderBoardScrolls =
      station === 'order_board' &&
      isNightPeriod(this.hourFloat) &&
      this.deliveries.some((d) => !d.delivered);
    if (hasOrderBoardScrolls) {
      this.audio.playParchmentScroll(true, true);
    } else {
      this.audio.playInteract();
    }
    this.emitHud();
  }

  private openDialogue(dialogue: ActiveDialogue) {
    if (
      dialogue.kind === 'shop' &&
      dialogue.shopId === 'lantern_atelier' &&
      this.isDay2LanternTutorialStepActive() &&
      this.barkCoins < 120
    ) {
      this.barkCoins = 120;
    }
    this.activeDialogue = dialogue;
    this.keysHeld.clear();
    this.isDraggingLook = false;
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
    this.audio.playInteract();
    this.emitHud();
  }

  private endGame(outcome: GameOutcome) {
    this.healAnimTimer = 0;
    this.wateringAnimTimer = 0;
    this.outcome = outcome;
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      try {
        localStorage.setItem(BEST_SCORE_KEY, String(this.bestScore));
      } catch {
        // ignore
      }
    }
    this.notifyProgressChanged(true);
    this.setMode('gameover');
  }

  private getInteractableById(id: string): InteractableInfo | undefined {
    if (!this.interactableByIdMap || this.interactableByIdMap.size !== this.world.interactables.length) {
      const map = new Map<string, InteractableInfo>();
      for (let i = 0; i < this.world.interactables.length; i++) {
        const item = this.world.interactables[i];
        map.set(item.id, item);
      }
      this.interactableByIdMap = map;
    }
    return this.interactableByIdMap.get(id);
  }

  private emitHud(force = false) {
    const atmo = computeAtmosphere(this.hourFloat);
    const escalation = computeNightEscalation(this.hourFloat, this.day);
    const inCrossroadsFog =
      atmo.nightBlueFogFactor > 0.2 && isInCrossroadsFog(this.body.x, this.body.z);
    const nextOrder = this.deliveries.find((d) => !d.delivered) ?? this.deliveries[0];
    let backpackHoveredItem: HudSnapshot['backpackHoveredItem'] = null;
    if (this.backpackPhase === 'open' && this.backpackHoveredEntry) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      const pos = this.backpackRig.getItemScreenPos(
        this.backpackHoveredEntry.key,
        this.camera,
        rect.width || window.innerWidth,
        rect.height || window.innerHeight
      );
      if (pos) {
        const k = this.backpackHoveredEntry.kind;
        backpackHoveredItem = {
          name: this.backpackHoveredEntry.name,
          count: this.backpackHoveredEntry.count,
          showCount: k !== 'raincoat' && k !== 'mushroom_coat' && k !== 'watering_can' && k !== 'bestiary',
          screenX: Math.round(rect.left + pos.x),
          screenY: Math.round(rect.top + pos.y),
        };
      }
    }

    const jumpscareProgress =
      this.jumpscareTimer > 0
        ? Math.min(1, Math.max(0, 1 - this.jumpscareTimer / this.jumpscareDuration))
        : 0;

    const clockText = formatClock(this.hourFloat);
    const roundedHealth = Math.round(this.health);
    const roundedStamina = Math.round(this.stamina);
    const roundedOil = Math.round(this.lanternOil);
    const roundedX = Math.round(this.body.x);
    const roundedZ = Math.round(this.body.z);
    const roundedAlt = Math.max(0, Math.round(this.body.y - floorHeightAt(this.body.x, this.body.z)));
    const mapOpen = this.activeOverlay === 'map';
    const dfX = Math.round(this.world.dragonflyGroup.position.x);
    const dfZ = Math.round(this.world.dragonflyGroup.position.z);
    const cauldronEval = this.getCachedCauldronEval(this.settings.language);
    const onSafeShortcut = this.isOnSafeShortcut();
    const tutorialDayView = evaluateDailyTutorialState(
      {
        day: this.day,
        hourFloat: this.hourFloat,
        tutorialCompleted: this.tutorialCompleted,
        tutorialProgress: this.tutorialProgress,
        hasPolaroidCamera: this.hasPolaroidCamera,
        hasBestiaryKit: this.hasBestiaryKit,
        hasRecipeBook: this.hasRecipeBook,
        hasWateringCan: this.hasWateringCan,
        hasRaincoat: this.hasRaincoat,
        wearingRaincoat: this.wearingRaincoat,
        cabinHearthLit: isCabinHearthLit(this.cabinFireState),
        sticksCarried: this.cabinFireState.sticksCarried,
        shedSticks: this.cabinFireState.shedSticks,
        ingredients: this.ingredients,
        craftedPotions: this.craftedPotions,
        shelfPotions: countShelfPotions(this.shelfSlots),
        packedBoxes: this.packedBoxes,
        gardenBeds: this.gardenBeds,
        cauldronIngredients: this.cauldronIngredients,
        packingBenchPotionId: this.packingBenchPotionId,
        activeContractOrderId: this.activeContractOrderId,
        deliveries: this.deliveries,
        equippedIngredientId: this.isHoldingIngredient() ? this.equippedIngredientId : null,
        equippedPotionId: this.isHoldingPotion() ? this.equippedPotionId : null,
        holdingEmptyFlask: this.isHoldingEmptyFlask(),
        isCarryingBox: this.isCarryingBox(),
        isMounted: this.body.isMounted,
        dragonflyHydratedToday: this.dragonflyCare.hydratedToday,
        wellBucketState: this.dragonflyCare.wellBucketState,
        wateringCanWater: this.dragonflyCare.wateringCanWater,
        seeds: this.seeds,
        polaroidShotsCount:
          this.bestiaryDiscoveredIds.length + this.scenicPolaroidPhotos.length,
        playerX: roundedX,
        playerZ: roundedZ,
        deliveredTodayCount: this.getDeliveredTodayCountForCurrentDay(),
        orderHistory: this.orderHistory,
        lanternLevel: this.upgrades.lanternLevel,
        barkCoins: this.barkCoins,
        isCrouching: this.crouchProgress > 0.3 || this.crouchToggled || this.ctrlHeldToCrouch,
      },
      this.settings.language
    );

    const fp = [
      this.mode,
      this.outcome ?? '',
      this.activeStation,
      this.activeBedId ?? '',
      this.activeOrderBoardOrderId ?? '',
      this.activeDialogue ? `${this.activeDialogue.kind}:${'orderId' in this.activeDialogue ? this.activeDialogue.orderId : this.activeDialogue.shopId}` : '',
      this.activeOverlay,
      this.day,
      clockText,
      atmo.phase,
      roundedHealth,
      this.maxHealth,
      roundedStamina,
      this.maxStamina,
      roundedOil,
      this.maxLanternOil,
      this.lanternMode,
      this.oilFlasks,
      this.barkCoins,
      Math.round(this.score),
      Math.round(this.bestScore),
      this.activeContractOrderIds.join(','),
      this.carriedParcels.map((p) => `${p.orderId}:${p.slot}`).join(','),
      this.deliveries.map((d) => `${d.id}:${d.delivered ? 1 : 0}`).join(','),
      this.activePrompt ? `${this.activePrompt.available ? 1 : 0}:${this.activePrompt.label}:${this.activePrompt.hint}` : '',
      this.toastMessage ?? '',
      this.bestiaryAlertText ?? '',
      this.animalStealthHintText ?? '',
      this.polaroidFilmHintText ?? '',
      this.recentBadgeUnlock?.unlockSeq ?? 0,
      this.settings.language,
      this.settings.graphicsQuality ?? 'high',
      this.settings.muted ? 1 : 0,
      this.settings.difficulty,
      this.settings.headBobEnabled ? 1 : 0,
      this.settings.ps1JitterEnabled ? 1 : 0,
      this.settings.bottomHudHintsEnabled ? 1 : 0,
      this.settings.inputModePreference,
      this.settings.masterVolume,
      this.settings.sfxVolume,
      this.settings.ambienceVolume,
      this.settings.voicesVolume,
      this.getActiveControlMode(),
      this.body.isMounted ? 1 : 0,
      this.body.isCrouching ? 1 : 0,
      this.isPointerLocked ? 1 : 0,
      this.isBeingDragged ? 1 : 0,
      Math.round(this.dragIntensity * 20),
      Math.round(this.activeDragStruggle * 100),
      this.activeDragMonsterName ?? '',
      this.leftHandItem,
      this.equippedPotionId ?? '',
      this.equippedIngredientId ?? '',
      this.polaroidViewfinderActive ? 1 : 0,
      this.polaroidEquipPhase,
      this.polaroidFilmRemaining,
      Math.round(this.polaroidZoom * 100),
      Math.round(this.polaroidFlashAlpha * 100),
      this.polaroidDevelopTimer > 0 ? 1 : 0,
      this.polaroidReloadTimer > 0 ? 1 : 0,
      this.bestiaryBookPhase,
      this.bestiaryLastSpread,
      this.bestiaryFlipProgress > 0 ? 1 : 0,
      this.bestiaryDiscoveredIds.length,
      this.recipeBookPhase,
      this.recipeBookLastSpread,
      this.recipeBookFlipProgress > 0 ? 1 : 0,
      this.discoveredRecipes.size,
      this.backpackPhase,
      this.backpackEmpty ? 1 : 0,
      backpackHoveredItem ? `${backpackHoveredItem.name}:${backpackHoveredItem.screenX}:${backpackHoveredItem.screenY}` : '',
      this.cauldronIngredients.join(','),
      cauldronEval.state,
      this.packingBenchPotions.join(','),
      roundedX,
      roundedZ,
      roundedAlt,
      mapOpen ? `${Math.round(this.body.yaw * 20)}:${dfX}:${dfZ}:${Math.round(this.world.dragonflyGroup.rotation.y * 20)}` : '',
      this.wakeCutsceneHud.active ? `${this.wakeCutsceneHud.phase}:${Math.round(this.wakeCutsceneHud.eyelidOpen * 20)}:${Math.round(this.wakeCutsceneHud.wakeLightBoost * 20)}:${Math.round(this.wakeCutsceneHud.fadeInAlpha * 20)}:${Math.round(this.wakeCutsceneHud.breathingOffset * 20)}` : '',
      this.jumpscareTimer > 0 ? `${this.jumpscareSeq}:${Math.round(jumpscareProgress * 100)}` : '',
      Math.ceil(this.sprintBoostTimer),
      Math.ceil(this.berrySpeedTimer),
      Math.ceil(this.berryRegenTimer),
      Math.ceil(this.berryJumpTimer),
      Math.ceil(this.coldImmunityTimer),
      this.nearCampfireWarmth ? 1 : 0,
      this.waterZone,
      this.submergedEye ? 1 : 0,
      this.weatherState.kind,
      Math.round(this.weatherState.rainIntensity * 20),
      Math.round((this.weatherState.snowIntensity ?? 0) * 20),
      getSeasonForDay(this.day),
      Math.round(this.soakedIntensity * 20),
      inCrossroadsFog ? 1 : 0,
      onSafeShortcut ? 1 : 0,
      Math.round(escalation * 100),
      this.completedDeliveriesCount,
      this.dayDeliveriesCount,
      this.dragonflyCare.wellBucketState,
      this.dragonflyCare.wateringCanWater,
      this.tutorialCompleted ? 1 : 0,
      this.tutorialReturnedToCabin ? 1 : 0,
      this.hasRaincoat ? 1 : 0,
      this.wearingRaincoat ? 1 : 0,
      this.hasMushroomCoat ? 1 : 0,
      this.wearingMushroomCoat ? 1 : 0,
      this.hasWateringCan ? 1 : 0,
      this.hasPolaroidCamera ? 1 : 0,
      this.hasBestiaryKit ? 1 : 0,
      this.hasRecipeBook ? 1 : 0,
      this.healAnimTimer > 0 ? this.healAnimId : 0,
      this.sneezeAnimTimer > 0 ? this.sneezeAnimId : 0,
      this.roadGiantState.showWarning ? 1 : 0,
      this.roadGiantState.blackoutScreen ? 1 : 0,
      this.coldState.hasCold ? 1 : 0,
      this.coldState.coldNightsRemaining ?? 0,
      this.coldState.pendingCold ? 1 : 0,
      Math.round(this.coldState.exposure),
      this.cabinFireState.sticksCarried,
      this.cabinFireState.shedSticks,
      isCabinHearthLit(this.cabinFireState) ? 1 : 0,
      Math.round(this.cabinFireState.hearthFuel * 10),
      this.getBaseMaxHealth(),
      this.getBaseMaxStamina(),
      this.cabinOilCharges,
      this.carryingPurchasedOilBarrel ? 1 : 0,
      this.activeGalleryPinId ?? '',
      this.achievementState.unlockedIds.length,
      Object.values(this.ingredients).join(','),
      Object.values(this.seeds).join(','),
      Object.values(this.craftedPotions).join(','),
      Object.values(this.packedBoxes).join(','),
      Object.values(this.consumables).join(','),
      Object.values(this.upgrades).join(','),
      this.shelfSlots.join(','),
      this.gardenBeds.map((b) => `${b.unlocked ? 1 : 0}:${b.stage}:${b.watered ? 1 : 0}:${b.ingredientId ?? ''}`).join(','),
      `${this.townReputation.mushroom_skylight},${this.townReputation.mirror_bridge},${this.townReputation.willow_root}`,
      this.orderHistory.length,
      this.activeOrderStampEvent?.id ?? 0,
      this.crystalFocusPhase,
      this.mirrorFocusPhase,
      this.tutorialProgress.completedDays.join(','),
      Object.values(this.tutorialProgress.flags)
        .map((v) => (v ? '1' : '0'))
        .join(''),
      this.lastTutorialDayRewardText ?? '',
      tutorialDayView ? `${tutorialDayView.stepId}:${tutorialDayView.body}` : '',
      this.blackCutscene.active
        ? `${this.blackCutscene.id}:${this.blackCutscene.phase}:${this.blackCutscene.slideIndex}:${Math.round(this.blackCutscene.revealProgress * 60)}:${Math.round(this.blackCutscene.backdropAlpha * 100)}:${Math.round(this.blackCutscene.textAlpha * 100)}:${this.blackCutscene.phase === 'waiting' ? Math.round(Math.min(1, this.blackCutscene.phaseTimer / 0.55) * 40) : 0}`
        : '',
    ].join('|');

    if (!force && fp === this.lastHudFingerprint) {
      return;
    }
    this.lastHudFingerprint = fp;

    const activeBestiaryEntry =
      this.leftHandItem === 'bestiary' && this.bestiaryBookPhase === 'open'
        ? getBestiaryEntryForSpread(this.bestiaryLastSpread)
        : null;
    const activeBestiaryDiscovered =
      activeBestiaryEntry !== null && this.bestiaryDiscoveredIds.includes(activeBestiaryEntry.id);
    let bestiaryCurrentPhotoDataUrl: string | null = null;
    if (activeBestiaryEntry && activeBestiaryDiscovered) {
      bestiaryCurrentPhotoDataUrl = this.bestiaryPhotos[activeBestiaryEntry.id] ?? null;
      if (!bestiaryCurrentPhotoDataUrl) {
        let cachedFallback = this.bestiaryFallbackPhotoUrls[activeBestiaryEntry.id];
        if (!cachedFallback) {
          cachedFallback = buildFallbackBestiaryPortraitDataUrl(activeBestiaryEntry);
          if (cachedFallback) {
            this.bestiaryFallbackPhotoUrls[activeBestiaryEntry.id] = cachedFallback;
          }
        }
        bestiaryCurrentPhotoDataUrl = cachedFallback || null;
      }
    }

    const hudSeasonState = evaluateSeasonState(this.day, this.hourFloat);
    this.onHudUpdate({
      mode: this.mode,
      outcome: this.outcome,
      activeStation: this.activeStation,
      activeBedId: this.activeBedId,
      activeOrderBoardOrderId: this.activeOrderBoardOrderId,
      activeDialogue: this.activeDialogue,
      activeOverlay: this.activeOverlay,
      day: this.day,
      hourFloat: this.hourFloat,
      clockText,
      phase: atmo.phase,
      season: hudSeasonState.season,
      dayInSeason: hudSeasonState.dayInSeason,
      health: roundedHealth,
      maxHealth: this.maxHealth,
      baseMaxHealth: this.getBaseMaxHealth(),
      stamina: Math.round(this.stamina),
      maxStamina: this.maxStamina,
      baseMaxStamina: this.getBaseMaxStamina(),
      lanternOil: Math.round(this.lanternOil),
      maxLanternOil: this.maxLanternOil,
      lanternMode: this.lanternMode,
      lanternEmber: this.lanternOil <= 0.01,
      oilFlasks: this.oilFlasks,
      potionsCarried: this.potionsCarried,
      maxPotions: this.maxPotions,
      maxIngredients: this.maxIngredients,
      maxOilFlasks: this.maxOilFlasks,
      barkCoins: this.barkCoins,
      upgrades: { ...this.upgrades },
      consumables: { ...this.consumables },
      sprintBoostTimer: Math.ceil(this.sprintBoostTimer),
      berrySpeedTimer: Math.ceil(this.berrySpeedTimer),
      berryRegenTimer: Math.ceil(this.berryRegenTimer),
      berryJumpTimer: Math.ceil(this.berryJumpTimer),
      waterZone: this.waterZone,
      submergedEye: this.submergedEye,
      ingredients: { ...this.ingredients },
      seeds: { ...this.seeds },
      craftedPotions: { ...this.craftedPotions },
      shelfPotions: countShelfPotions(this.shelfSlots),
      packedBoxes: { ...this.packedBoxes },
      activeParcelTownId: this.activeParcelTownId,
      hasWateringCan: this.hasWateringCan,
      hasPolaroidCamera: this.hasPolaroidCamera,
      hasBestiaryKit: this.hasBestiaryKit,
      hasRecipeBook: this.hasRecipeBook,
      hasRaincoat: this.hasRaincoat,
      wearingRaincoat: this.wearingRaincoat,
      hasMushroomCoat: this.hasMushroomCoat,
      wearingMushroomCoat: this.wearingMushroomCoat,
      hasCold: this.coldState.hasCold,
      coldNightsRemaining: this.coldState.hasCold
        ? Math.max(1, this.coldState.coldNightsRemaining ?? COLD_DURATION_NIGHTS)
        : 0,
      pendingCold: this.coldState.pendingCold,
      rainExposure: Math.round(this.coldState.exposure),
      coldImmunityTimer: Math.ceil(this.coldImmunityTimer),
      nearCampfire: this.nearCampfireWarmth,
      sticksCarried: this.cabinFireState.sticksCarried,
      maxCarriedSticks: MAX_CARRIED_STICKS,
      shedSticks: this.cabinFireState.shedSticks,
      maxShedSticks: MAX_WOOD_SHED_STICKS,
      cabinHearthLit: isCabinHearthLit(this.cabinFireState),
      cabinHearthFuel: Number(this.cabinFireState.hearthFuel.toFixed(2)),
      cabinHearthMaxFuel: MAX_HEARTH_FUEL,
      sneezeAnimActive: this.sneezeAnimTimer > 0,
      sneezeAnimId: this.sneezeAnimId,
      gardenBeds: this.gardenBeds.map((b) => ({ ...b })),
      leftHandItem: this.leftHandItem,
      equippedPotionId: this.isHoldingPotion() ? this.equippedPotionId : null,
      equippedIngredientId: this.isHoldingIngredient() ? this.equippedIngredientId : null,
      holdingEmptyFlask: this.isHoldingEmptyFlask(),
      holdingWateringCan: this.isHoldingWateringCan(),
      holdingWaterBucket: this.isHoldingWaterBucket(),
      waterBucketHasWater: doesHeldBucketHaveWater(this.dragonflyCare),
      wateringCanWater: this.dragonflyCare.wateringCanWater,
      maxWateringCanWater: MAX_WATERING_CAN_WATER,
      wellBucketState: this.dragonflyCare.wellBucketState,
      holdingBestiary: this.hasBestiaryKit && this.leftHandItem === 'bestiary',
      holdingRecipeBook: this.hasRecipeBook && this.leftHandItem === 'recipe_book',
      holdingPolaroidFilm: this.isHoldingPolaroidFilm(),
      polaroidViewfinderActive: this.polaroidViewfinderActive,
      polaroidEquipPhase: this.polaroidEquipPhase,
      polaroidShotsCount: this.bestiaryDiscoveredIds.length + this.scenicPolaroidPhotos.length,
      polaroidFilmRemaining: this.polaroidFilmRemaining,
      polaroidFilmMax: POLAROID_FILM_CAPACITY,
      polaroidFilmCartridges: this.consumables.polaroidFilmCartridges,
      polaroidReloading: this.polaroidReloadTimer > 0,
      polaroidZoom: Number(this.polaroidZoom.toFixed(2)),
      polaroidMinZoom: getCameraZoomBounds(
        this.upgrades.cameraLensLevel,
        this.upgrades.cameraWideAngleLevel
      ).minZoom,
      polaroidMaxZoom: getCameraZoomBounds(
        this.upgrades.cameraLensLevel,
        this.upgrades.cameraWideAngleLevel
      ).maxZoom,
      polaroidFlashAlpha: Number(this.polaroidFlashAlpha.toFixed(3)),
      polaroidDeveloping: this.polaroidDevelopTimer > 0,
      bestiaryBookPhase: this.bestiaryBookPhase,
      bestiaryBookSpread: this.bestiaryLastSpread,
      bestiaryBookTotalSpreads: BESTIARY_TOTAL_SPREADS,
      bestiaryDiscoveredCount: this.bestiaryDiscoveredIds.length,
      bestiaryTotalCount: BESTIARY_TOTAL_ENTRIES,
      bestiaryDiscoveredIds: [...this.bestiaryDiscoveredIds],
      bestiaryPageBounds: this.bestiaryPageBounds,
      bestiaryFlipping: this.bestiaryFlipProgress > 0,
      bestiaryCurrentPhotoDataUrl,
      bestiaryAlertText: this.bestiaryAlertText,
      recipeBookPhase: this.recipeBookPhase,
      recipeBookSpread: this.recipeBookLastSpread,
      recipeBookTotalSpreads: RECIPE_BOOK_TOTAL_SPREADS,
      recipeBookPageBounds: this.recipeBookPageBounds,
      recipeBookFlipping: this.recipeBookFlipProgress > 0,
      photoGalleryItems:
        this.activeOverlay === 'gallery' ? this.buildHudPhotoGalleryItems() : [],
      photoGallerySelectedId:
        this.activeOverlay === 'gallery' ? this.activeGalleryPinId : null,
      backpackOpen: this.backpackPhase === 'opening' || this.backpackPhase === 'open',
      backpackEmpty: this.backpackEmpty,
      backpackHoveredItem,
      cauldronIngredients: [...this.cauldronIngredients],
      cauldronState: this.getCachedCauldronEval(this.settings.language).state,
      cauldronReadyPotionId:
        this.getCachedCauldronEval(this.settings.language).craftResult?.potionId ?? null,
      discoveredIngredients: [...this.discoveredIngredients],
      discoveredRecipes: [...this.discoveredRecipes],
      packingBenchPotionId: this.packingBenchPotionId,
      packingBenchPotions: [...this.packingBenchPotions],
      cabinOilCharges: this.cabinOilCharges,
      maxCabinOilCharges: MAX_CABIN_OIL_CHARGES,
      carryingPurchasedOilBarrel: this.carryingPurchasedOilBarrel,
      isCarryingBox: this.isCarryingBox(),
      isCrouching: Boolean(
        this.body.isCrouching && !this.body.isMounted && this.waterZone !== 'deep'
      ),
      animalStealthHintText: this.animalStealthHintText,
      polaroidFilmHintText: this.polaroidFilmHintText,
      isMounted: this.body.isMounted,
      isRidingDragonfly: this.body.isMounted,
      dragonflyDryDays: this.dragonflyCare.dryDays,
      dragonflyHydratedToday: this.dragonflyCare.hydratedToday,
      dragonflyCanSprint: canDragonflySprint(this.dragonflyCare),
      isPointerLocked: this.isPointerLocked,
      isBeingDragged: this.isBeingDragged,
      dragIntensity: this.dragIntensity,
      struggleProgress: this.activeDragStruggle,
      dragMonsterName: this.activeDragMonsterName,
      nightEscalation: escalation,
      weatherState: this.weatherState.kind,
      rainIntensity: this.weatherState.rainIntensity,
      snowIntensity: this.weatherState.snowIntensity ?? 0,
      soakedIntensity: Number(this.soakedIntensity.toFixed(3)),
      inCrossroadsFog,
      onSafeShortcut: this.isOnSafeShortcut(),
      playerX: Math.round(this.body.x),
      playerZ: Math.round(this.body.z),
      playerYaw: this.body.yaw,
      dragonflyX: Math.round(this.world.dragonflyGroup.position.x),
      dragonflyZ: Math.round(this.world.dragonflyGroup.position.z),
      dragonflyYaw: this.world.dragonflyGroup.rotation.y,
      altitude: Math.max(0, Math.round(this.body.y - floorHeightAt(this.body.x, this.body.z))),
      completedDeliveriesCount: this.completedDeliveriesCount,
      dayDeliveriesCount: this.dayDeliveriesCount,
      currentDeliveryNumber: nextOrder?.orderNumber ?? this.completedDeliveriesCount + 1,
      tutorialCompleted: this.tutorialCompleted,
      tutorialReturnedToCabin: this.tutorialReturnedToCabin,
      tutorialRewardGranted: this.tutorialRewardGranted,
      tutorialDayView,
      lastTutorialDayRewardText: this.lastTutorialDayRewardText,
      activeContractOrderId: this.activeContractOrderId,
      activeContractOrderIds: [...this.activeContractOrderIds],
      carriedParcels: this.carriedParcels.map((p) => ({ ...p })),
      activeHandParcelOrderId: this.getHandParcel()?.orderId ?? null,
      deliveries: this.deliveries.map((d) => ({ ...d })),
      orderHistory: this.orderHistory.map((h) => ({ ...h })),
      townReputation: { ...this.townReputation },
      activeOrderStampEvent: this.activeOrderStampEvent,
      crystalFocusActive: this.crystalFocusPhase !== 'idle',
      crystalScreenBounds:
        this.crystalFocusPhase !== 'idle' ? this.crystalScreenBounds : [],
      mirrorFocusActive: this.mirrorFocusPhase !== 'idle',
      faunaMarkers:
        this.activeOverlay === 'map'
          ? this.world.critters.map((c) => {
              const fc = getFaunaCopy(c.kind, this.settings.language, {
                label: c.interactable.label,
                hint: c.interactable.hint,
                dropLabel: c.dropLabel,
              });
              return {
                id: c.id,
                zoneId: c.zoneId,
                species: c.kind,
                label: fc.label,
                dropLabel: fc.dropLabel,
                x: Math.round(c.group.position.x),
                z: Math.round(c.group.position.z),
                active: c.group.visible && !c.captured,
                onCooldown: c.captured || c.cooldown > 0,
              };
            })
          : EMPTY_FAUNA_MARKERS,
      activePrompt: this.activePrompt,
      toastMessage: this.toastMessage,
      healAnimActive: this.healAnimTimer > 0,
      healAnimId: this.healAnimId,
      settings: { ...this.settings },
      activeControlMode: this.getActiveControlMode(),
      score: Math.round(this.score),
      bestScore: Math.round(this.bestScore),
      achievements: this.exportAchievementsState(),
      recentBadgeUnlock: this.recentBadgeUnlock ? { ...this.recentBadgeUnlock } : null,
      wakeCutscene: { ...this.wakeCutsceneHud },
      jumpscare: {
        active: this.jumpscareTimer > 0,
        seq: this.jumpscareSeq,
        progress: Number(jumpscareProgress.toFixed(3)),
        phraseCount:
          this.jumpscareTimer > 0
            ? Math.min(28, 2 + Math.floor(jumpscareProgress * 26))
            : 0,
      },
      roadGiantWarning: this.roadGiantState.showWarning,
      roadGiantBlackout: this.roadGiantState.blackoutScreen,
      narrativeCutscene: buildBlackCutsceneHudView(this.blackCutscene),
      coop: this.buildCoopHudSnapshot(),
      appearance: { ...this.playerAppearance },
    });
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.clearPendingTimeouts();

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    window.removeEventListener('pointerdown', this.handleGlobalPointerDown);
    document.removeEventListener('visibilitychange', this.handleVisibility);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);

    const canvas = this.renderer.domElement;
    canvas.removeEventListener('mousedown', this.handleMouseDown);
    canvas.removeEventListener('wheel', this.handleWheel);
    canvas.removeEventListener('contextmenu', this.handleContextMenu);
    canvas.removeEventListener('touchstart', this.handleCanvasTouchStart);
    canvas.removeEventListener('touchmove', this.handleCanvasTouchMove);
    canvas.removeEventListener('touchend', this.handleCanvasTouchEnd);
    canvas.removeEventListener('touchcancel', this.handleCanvasTouchEnd);
    window.removeEventListener('mouseup', this.handleMouseUp);
    window.removeEventListener('mousemove', this.handleMouseMove);
    canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);

    if (document.pointerLockElement === canvas) {
      document.exitPointerLock?.();
    }

    this.particleGeo.dispose();
    this.particleMat.dispose();
    this.rainGeo.dispose();
    this.rainMat.dispose();
    this.snowGeo.dispose();
    this.snowMat.dispose();
    this.snowTex.dispose();
    this.boltGeo.dispose();
    this.boltMat.dispose();
    this.skyTitleGeo.dispose();
    this.skyTitleMat.dispose();
    this.skyTitleTex.dispose();
    this.photoCaptureRT.dispose();
    this.mirrorRT.dispose();
    this.ps1RenderTarget.dispose();
    this.ps1PostPass.dispose();
    this.protagonist.dispose();
    this.coopRadioVoice.dispose();
    this.stopCoopRadioMicStream();
    this.coopManager?.dispose();
    this.coopManager = null;
    this.remoteProtagonist?.dispose();
    this.remoteProtagonist = null;
    this.world.dispose();
    this.backpackRig.dispose();
    this.viewmodel.dispose();
    this.materials.dispose();
    this.audio.dispose();
    this.renderer.dispose();

    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
