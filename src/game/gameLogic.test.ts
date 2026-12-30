import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { animateNightMonsterVisual, buildNightMonsters, type NightMonsterVisual } from './monsterBuilder';
import {
  COOP_CHAT_MAX_LENGTH,
  COOP_PEER_ID_PREFIX,
  COOP_ROOM_CODE_LENGTH,
  COOP_SEND_INTERVAL_SEC,
  generateCoopRoomCode,
  lerpAngleRad,
  lerpRemotePlayerState,
  normalizeCoopRoomCode,
  PEERJS_CDN_URL,
  roomCodeToPeerId,
  sanitizeCoopChatText,
  sanitizeRemoteAppearancePacket,
  sanitizeRemoteChatPacket,
  sanitizeRemoteEconomySyncPacket,
  sanitizeRemoteGiveItemPacket,
  sanitizeRemotePingPacket,
  sanitizeRemotePlayerPacket,
  type CoopPlayerStatePacket,
} from './coopP2P';
import { computeCoopRadioLink, computeRadioSignalAt } from './coopRadio';
import {
  BODY_COLOR_PRESETS,
  DEFAULT_BODY_COLOR_ID,
  DEFAULT_HAT_COLOR_ID,
  HAT_COLOR_PRESETS,
  isValidBodyColorId,
  isValidHatColorId,
  sanitizePlayerAppearance,
} from './playerAppearance';
import {
  buildProtagonistModel,
  evaluateProtagonistPose,
  evalWizardHatCenterline,
  evalWizardHatSurface,
  PROTAGONIST_BELT_ITEM_COUNT,
  PROTAGONIST_BELT_Y,
  PROTAGONIST_CAP_BASE_Y,
  PROTAGONIST_CAP_RADIUS,
  PROTAGONIST_EYE_HEIGHT,
  PROTAGONIST_HEAD_BASE_Y,
  PROTAGONIST_HEAD_CENTER_Y,
  PROTAGONIST_HEAD_RADII,
  PROTAGONIST_HEIGHT,
  PROTAGONIST_PENDANT_COUNT,
  PROTAGONIST_TORSO_BASE_Y,
  PROTAGONIST_TORSO_SCALE,
  sampleProtagonistFlatPanelZ,
  sampleProtagonistSurfaceRadius,
} from './protagonistBuilder';
import { computeHatGemGlowProfile } from './protagonistHatBuilder';
import {
  clampThirdPersonDistance,
  computeFirstPersonAvatarOffsets,
  computeThirdPersonCameraPose,
  stepThirdPersonZoom,
  THIRD_PERSON_DEFAULT_DIST,
  THIRD_PERSON_MAX_DIST,
  THIRD_PERSON_MIN_DIST,
  toggleCameraPerspectiveMode,
} from './cameraPerspective';
import {
  AMANITA_WORKSHOP_LOCAL,
  isPointInThreeKeysClearing,
  isPointInThreeKeysMist,
  isPointInThreeKeysWater,
  MIRROR_BRIDGE_SIDE_LAKES,
  MIRROR_MEETING_HALL_LOCAL,
  sampleThreeKeysClearingTerrainY,
  THREE_KEYS_CLEARING,
  WILLOW_ROOT_OVERPASS_ARCHES,
} from './worldLoreLandmarks';
import {
  CABIN_MIRROR_COLLIDER,
  CABIN_MIRROR_GLASS_BOUNDS,
  CABIN_MIRROR_LOCAL,
  createMirrorReflectionWorkspace,
  MIRROR_INSPECT_AVATAR_DIST,
  MIRROR_INSPECT_CAM_DIST,
  MIRROR_INSPECT_EYE_HEIGHT,
  MIRROR_INSPECT_FOV,
  MIRROR_INSPECT_LOOK_Y,
  updateMirrorReflectionCamera,
} from './cabinMirror';
import {
  abandonActiveOrder,
  abandonOrderContract,
  ALL_POTION_IDS,
  cancelUndeliveredOrdersOnSleep,
  canStartHealPotion,
  CAULDRON_RECIPE_BOOK,
  COMPLEX_POTION_IDS,
  countShelfPolaroidFilms,
  countShelfPotions,
  createEmptyIngredients,
  createEmptyPackedBoxes,
  createEmptyPotions,
  createEmptySeeds,
  createEmptyShelfSlots,
  createIndependentOrdersForNight,
  createOrdersForDay,
  createOrdersPreservingActiveContract,
  createOrdersPreservingActiveContracts,
  ensureOrderBoardSlotsFilled,
  evaluateCauldronMix,
  findFirstEmptyShelfSlot,
  formatDayDeliveriesHudLine,
  formatOrderAcceptedTime,
  formatOrderTagWithDeadline,
  formatOrderUrgentDeadlineClock,
  formatOrderUrgentDeadlineText,
  generateRandomDeliveryOrder,
  getDeliveryHudStatus,
  getFirstDeliveryTutorialStep,
  getOrderBoardVisibleSlots,
  getOrderBoxScaleFactor,
  getOrderHouseShortLabel,
  getOrderRequiredCount,
  getOrderUrgentDeadlineHours,
  getPackedBoxLabel,
  getPotionIngredients,
  getRecipePosterEntries,
  HEAL_ANIM_DURATION,
  HEAL_POTION_AMOUNT,
  INGREDIENT_LIST,
  isComplexPotion,
  MAX_CAULDRON_INGREDIENTS,
  packOrderIntoCarriedParcels,
  packPotionIntoBox,
  pickIndependentRandomTownId,
  placePolaroidFilmInShelfSlot,
  placePotionInShelfSlot,
  previewCraft,
  replenishDeliveredOrderSlot,
  selectOrderContract,
  selectOrderContracts,
  SHELF_SLOT_COUNT,
  SIMPLE_POTION_IDS,
  stepHealingPotionAnim,
  storePotionInShelf,
  swapCarriedParcelSlots,
  takePolaroidFilmFromShelfSlot,
  takePotionFromShelfInventory,
  takePotionFromShelfSlot,
  TOWN_IDS,
  TUTORIAL_COMPLETION_COIN_REWARD,
} from './alchemy';
import {
  addTownStaticColliders,
  getDeliveryHouseLayout,
  getDeliverySpotById,
  getNeighborhoodHousePlaqueTransform,
  HOUSE_NUMBER_PLAQUE_HEIGHT,
  HOUSE_NUMBER_PLAQUE_SIZE,
  isPointInsideDeliveryHouseInterior,
  isPointInsideShopInterior,
  isPointOnMirrorCityBridge,
  MIRROR_BRIDGE_Z_CENTERS,
  NEIGHBORHOOD_HOUSE_DOORS,
  SHOP_INTERIOR_LAYOUTS,
  TOWN_BLOCK_SLOTS,
  TOWN_CENTER_BY_ID,
  TOWN_DELIVERY_SPOTS,
  TOWN_HALF_EXTENT,
} from './townLayout';
import {
  canTriggerRoadGiantEncounter,
  createRoadGiantState,
  GIANT_MONSTER_HEIGHT_M,
  MIN_DAY_FOR_ROAD_GIANT,
  startRoadGiantCrossing,
  stepRoadGiantEncounter,
} from './roadGiantEncounter';
import {
  buildThreeTowns,
  buildTownStreetWaypoints,
  CLARABOIA_GIANT_MUSHROOM_SPECS,
  evaluateGiantMushroomClearance,
  getClaraboiaBuildingExclusionBoxes,
  isPointClearOfClaraboiaBuildings,
  NPC_ARRIVAL_TOLERANCE,
  sampleTownNpcSurfaceY,
  syncTownVillagerOrders,
  updateTownVillagerRoutines,
  type TownResidentVisual,
} from './townBuilder';
import {
  buildVillagerModel,
  CLARABOIA_MUSHROOM_HAT_PALETTE,
  createVillagerAppearanceProfile,
  createVillagerAssetPool,
  updateVillagerRigPose,
} from './villagerBuilder';
import type { Ps1MaterialSet } from './ps1Materials';
import {
  CAMPFIRE_COUNT,
  CAMPFIRE_PROXIMITY_IMMUNITY_CAP,
  CAMPFIRE_WARMTH_RADIUS,
  FOREST_CAMPFIRE_SPOTS,
  normalizeCampfireIndices,
  pickCampfireIndicesForNight,
  stepCampfireProximityWarmth,
} from './campfires';
import {
  INGREDIENT_SPRITES,
  POTION_SPRITES,
  RECIPE_RESULT_SPRITES,
} from './ingredientSprites';
import type { CarriedParcel, IngredientId, PotionId, RecipeId } from './types';
import {
  createInitialTutorialProgress,
  evaluateDailyTutorialState,
  getTutorialOrderRestriction,
  grantTutorialDayReward,
  sanitizeTutorialProgress,
  TUTORIAL_DAY_REWARDS,
  TUTORIAL_MAX_DAYS,
  type DailyTutorialEvalInput,
} from './tutorialSystem';
import {
  createInitialTownReputation,
  createOrderHistoryEntry,
} from './townReputation';
import {
  advanceGardenBedNight,
  createInitialGardenBeds,
  GARDEN_BED_UPGRADE_COSTS,
  GARDEN_DRY_GROWTH_DAYS,
  GARDEN_GROWTH_NIGHTS,
  GARDEN_WATERED_GROWTH_DAYS,
  getNextGardenBedUpgradeCost,
  getUnlockedGardenBedCount,
  harvestGardenBed,
  INITIAL_UNLOCKED_GARDEN_BEDS,
  interactWateringCanSpot,
  isGardenBedUnlocked,
  MAX_GARDEN_BEDS,
  plantSeedInBed,
  purchaseGardenBedUnlock,
  regenerateEmptySignatureGardenBeds,
  waterGardenBed,
} from './garden';
import {
  buildCanopyArchSide,
  buildTwistedTreeGeometries,
  mergeCompatibleGeometries,
} from './treeBuilder';
import {
  computePs1InternalSize,
  cycleGraphicsQuality,
  getGraphicsQualityLabel,
  GRAPHICS_QUALITY_KEY,
  GRAPHICS_QUALITY_PRESETS,
  isValidGraphicsQuality,
  loadStoredGraphicsQuality,
  saveStoredGraphicsQuality,
} from './ps1Config';
import { mergeStaticGroupMeshes } from './geometryMerge';
import { PS1_WORLD_LIGHT_COUNT } from './ps1Materials';
import {
  advanceGameHour,
  canPlayerSleep,
  computeAtmosphere,
  computeBedTransition,
  computeCabinLightDayNightBalance,
  computeCabinLightingProfile,
  computeCabinWindowAppearance,
  computeCelestialSkyPositions,
  computeNightBlueFogFactor,
  formatClock,
  getTimePhase,
  isDragonflyFlightWindow,
  isNightPeriod,
  REST_TO_DUSK_HOUR,
  START_HOUR,
} from './timeCycle';
import {
  CABIN_WINDOW_CURTAIN_HITBOX,
  createCabinDoorAndKeychainPhysics,
  createCabinLampPullPhysics,
  createDragonflyPlushSquishState,
  DESK_PICKUP_ANIM_DURATION,
  evaluateDeskPickupCameraSway,
  evaluateDeskPickupMotion,
  evaluateDragonflyPlushPose,
  impulseCabinLampPull,
  isDirectInteractableHitValid,
  PLUSH_SQUISH_DURATION,
  resolveDeskAndCurtainRaycastPriority,
  stepCabinDoorAndKeychainPhysics,
  stepCabinLampPullPhysics,
  stepDragonflyPlushSquish,
  STUDY_DESK_BOOK_STACK_LAYOUT,
  triggerDragonflyPlushSquish,
} from './cabinDecorBuilder';
import {
  areHostileMonstersUnlocked,
  CABIN_SAFE_ZONE_RADIUS,
  checkForcedLandingZone,
  computeForwardMonsterSpawn,
  computeNightEscalation,
  computeSignLanternRevealTarget,
  createMonsterSimState,
  generateOffRoadEncounterPlan,
  generateRouteEncounterPlan,
  getActiveMonsterCount,
  getDeliveryStage,
  getLanternLightProfile,
  getMaxPeacefulSightingsForDay,
  getMonsterSpeedMultiplier,
  getReactionTimeMultiplier,
  isHostileArchetype,
  isInCrossroadsFog,
  isPointInCabinSafeZone,
  MONSTER_MAX_ACTIVE_SECONDS,
  nextLanternMode,
  PEACEFUL_MONSTER_ARCHETYPES,
  rollOffRoadEncounterCount,
  rollSingleTripEncounterCount,
  ROUTE_EXCLUSIVE_MONSTER,
  scrambleSignText,
  stepMonsterAI,
  stepSignRevealProgress,
  UNCANNY_ARCHETYPES,
  type MonsterSimState,
} from './nightMonsters';
import {
  CABIN_CENTER,
  CABIN_CHIMNEY_PEAK_HEIGHT,
  CABIN_ROOF_PEAK_HEIGHT,
  cabinCeilingMaxYAt,
  CAMERA_NEAR_PLANE,
  canSafelyDismount,
  computeMountedDragonflyPose,
  computeTitleOrbitCameraPose,
  TITLE_CAMERA_MIN_Y_OFFSET,
  createCabinDoorCollider,
  createCachedGroundSampler,
  createInitialDeliveries,
  createStaticColliders,
  CROUCH_WALK_SPEED_MULT,
  DRAGONFLY_MAX_FLY_HEIGHT,
  DRAGONFLY_MOUNT_FORWARD_OFFSET,
  DRAGONFLY_MOUNT_MIN_ALTITUDE,
  DRAGONFLY_MOUNT_SCALE,
  DRAGONFLY_MOUNT_Y_OFFSET,
  EXHAUSTED_WALK_SPEED,
  floorHeightAt,
  groundHeightAt,
  PIER_CENTER,
  PLAYER_COLLISION_HEIGHT,
  PLAYER_CROUCH_COLLISION_HEIGHT,
  PLAYER_CROUCH_EYE_HEIGHT,
  PLAYER_EYE_HEIGHT,
  PLAYER_MOUNT_EYE_HEIGHT,
  PLAYER_RADIUS,
  resolveHorizontalCollision,
  SAFE_DISMOUNT_ALTITUDE,
  sanitizeMountedTakeoffState,
  SPRINT_SPEED,
  STAMINA_RECOVERY_THRESHOLD,
  stepPlayerMovement,
  syncCabinDoorCollider,
  WALK_SPEED,
  type PlayerBodyState,
  WELL_POS,
  WORLD_RADIUS,
} from './physics';
import {
  advanceDragonflyHydrationNight,
  canDragonflySprint,
  computeDragonflyGroundRunBlend,
  computeDragonflyLegPose,
  computeDragonflyParkedGroundY,
  computeDragonflyWingPose,
  createInitialDragonflyCareState,
  DRAGONFLY_DEHYDRATION_DAYS,
  DRAGONFLY_GROUND_REST_HEIGHT,
  getDragonflyInteractionPrompt,
  hydrateDragonflyWithBucket,
  lowerWellBucket,
  MAX_WATERING_CAN_WATER,
  raiseWellBucket,
  refillWateringCanAtWell,
  resetWellBucketForNewDay,
  returnBucketToWell,
  takeFilledWellBucket,
} from './dragonflyCare';
import {
  advanceCabinFireNight,
  canCauldronHeat,
  collectForestStick,
  createInitialCabinFireState,
  depositSticksToShed,
  feedCabinHearth,
  FOREST_STICK_COUNT,
  FOREST_STICK_DAILY_REPLENISH_COUNT,
  generateForestStickSpawns,
  isCabinHearthLit,
  MAX_CARRIED_STICKS,
  MAX_WOOD_SHED_STICKS,
  stepCabinHearthFuel,
  withdrawStickFromShed,
  WOOD_SHED_POS,
} from './cabinFireCold';
import {
  BOARD_SCROLL_CLOSE_MS,
  BOARD_SCROLL_OPEN_MS,
  BOARD_SCROLL_STAGGER_MS,
  computeCascadeScrollsState,
  computeScrollRollPositions,
  computeSingleScrollState,
  LIST_SCROLL_CLOSE_MS,
  LIST_SCROLL_OPEN_MS,
} from './parchmentAnim';
import {
  CANOPY_LANDING_ZONES,
  computeForestMapActorMarkers,
  distanceToAnyRoad,
  getRouteLength,
  isPointInMirrorPuddle,
  MIRROR_PUDDLES,
  NARROW_BRIDGES,
  resolveCrossroadsSignSideForViewer,
  ROUTE_CROSSROADS,
  sampleRoutePoint,
  TOWN_ROUTES,
  TRUNK_PATH,
} from './routes';
import {
  computeSquirrelClimbPose,
  FAUNA_BIOME_BY_SPECIES,
  FAUNA_HABITAT_ZONES,
  FAUNA_SPECIES_META,
  generateForestFaunaPlacements,
  getFaunaDetectionRadius,
  buildFrogVocalSyncTimeline,
  evaluateFrogVocalSacScale,
  FROG_GROUND_CLEARANCE,
  getWaterProximity,
  resolveFrogSupportSurfaceY,
  scareFaunaOnSneeze,
  scareFaunaOnSprint,
  STEALTH_HINT_ANIMAL_SPECIES,
  stepFaunaRespawns,
  stepFaunaStealthDetection,
  stepForestFaunaSounds,
  triggerFrogVocalSacSync,
  type FaunaSneezeTarget,
  type FaunaSpecies,
  type FaunaVocalTarget,
} from './faunaBuilder';
import {
  AMBIENCE_BUS_BOOST,
  buildAnimalSoundProfile,
  buildBotanicalHarvestSoundProfile,
  CABIN_HEARTH_POS,
  computeAnimalSoundSpatialParams,
  computeAudioBusGains,
  computeCabinHearthAudioProfile,
  computeDayNatureAudioProfile,
  computeDragonflyFlightAudioParams,
  computeDragonflyWingBeatParams,
  computeFaunaVocalizationIntervalSec,
  computeNarrativeTypewriterTickParams,
  computeNightAmbienceProfile,
  computeNightSuspenseProfile,
  computeNightSuspenseSpatialParams,
  computePlushSqueezeAudioParams,
  computeRainAudioProfile,
  computeScatteredNaturePosition,
  computeThunder3DAudioParams,
  computeWorldAnimalMaxDistance,
  createNightSuspenseDirectorState,
  DAY_NATURE_SOUND_VARIANTS,
  detectFootstepSurface,
  EARLY_NIGHT_SUSPENSE_VARIANTS,
  GameAudio,
  getRetroDragonflyBurstSequence,
  getRetroItemCollectSequence,
  getRetroPotionConsumeSequence,
  getRetroSneezeSequence,
  INTERACT_SFX_VOLUMES,
  MASTER_HEADROOM_BOOST,
  MASTER_LIMITER_CONFIG,
  NIGHT_FOREST_SOUND_VARIANTS,
  selectNextAmbientVariant,
  SFX_BUS_BOOST,
  shapeVolumeSliderCurve,
  stepNightSuspenseDirector,
  VOICES_BUS_BOOST,
} from './audio';
import { computeRaincoatReminderMessage } from './engine';
import { TOWN_SIGNPOST_LAYOUT } from './townBuilder';
import {
  CROSSROADS_SIGNPOST_LAYOUT,
  generateNightStarfieldLayout,
  NIGHT_STAR_COUNT,
  NIGHT_STAR_PIXEL_SIZE,
} from './worldBuilder';
import {
  FOREST_LAKES,
  generateLakeAquaticFlora,
  isPointNearAnyRoadOrBridge,
  sampleLakeStateAt,
  walkableLilyPadHeightAt,
  waterSurfaceHeightAt,
} from './lakes';
import {
  CABIN_FLORA_PROTECTED_RADIUS,
  computeDayButterflyVisibility,
  computeDayFlowerFireflyVisibility,
  fbmNoise2D,
  generateDayFlowerFireflyParticles,
  generateDayGlowingButterflies,
  generateTerrestrialFloraLayout,
  isCabinPerimeterSafe,
  proceduralNoise2D,
} from './floraSystem';
import { generateFullMapForestLayout } from './forestLayout';
import * as THREE from 'three';
import {
  BACKPACK_BASE_BACK_EXTENT,
  BACKPACK_BASE_FRONT_EXTENT,
  BACKPACK_BASE_HALF_WIDTH,
  BACKPACK_GROUND_CLEARANCE,
  buildBackpackInventoryEntries,
  computeBackpackSlotLayout,
  getBackpackBaseSampleOffsets,
  resolveBackpackSurfaceY,
} from './backpack3d';
import {
  COLD_DURATION_NIGHTS,
  COLD_EXPOSURE_THRESHOLD,
  COLD_STAMINA_REGEN_MULT,
  COLD_WALK_SPEED_MULT,
  COLD_WAKEUP_TOAST,
  computeHudWeatherTemperature,
  computeLightningFlashEnvelope,
  computeRainExposureModifiers,
  createInitialColdExposureState,
  createInitialWeatherState,
  getEffectiveColdMaxHealth,
  getEffectiveColdMaxStamina,
  getTargetSnowIntensity,
  interactCoatRackGarment,
  interactRaincoatRack,
  loadPersistedColdState,
  loadPersistedMushroomCoatState,
  loadPersistedRaincoatState,
  DAY_RAIN_PROBABILITY,
  NIGHT_RAIN_PROBABILITY,
  NORMAL_RAIN_SHARE,
  prepareWeatherForBedToNight,
  resetWeatherForNewDay,
  resolveDayTransitionCold,
  rollNextSneezeDelay,
  rollRainWeatherKind,
  rollSnowWeatherKind,
  savePersistedColdState,
  savePersistedMushroomCoatState,
  savePersistedRaincoatState,
  SNEEZE_MAX_INTERVAL_SEC,
  SNEEZE_MIN_INTERVAL_SEC,
  stepRainColdExposure,
  stepWeatherDirector,
  writeLightningBoltSegments,
  type StorageLike,
} from './weather';
import {
  DAYS_PER_SEASON,
  evaluateSeasonalFaunaBehavior,
  evaluateSeasonState,
  getBlendedSeasonClimateProfile,
  getNextSeason,
  getSeasonClimateProfile,
  getSeasonForDay,
  getSeasonLabel,
  SEASON_ORDER,
} from './seasons';
import { DIFFICULTY_ORDER, DIFFICULTY_PROFILES, isValidDifficultyId } from './difficulty';
import { GAME_HOURS_PER_SECOND } from './timeCycle';
import {
  BADGE_DEFINITIONS,
  buildFirestoreAchievementsPayload,
  createInitialAchievementState,
  evaluateAchievementUnlocks,
  GUEST_ACHIEVEMENTS_KEY,
  loadLocalAchievementsBackup,
  sanitizeAchievementState,
  saveLocalAchievementsBackup,
  VALID_BADGE_IDS,
} from './achievements';
import {
  getBadgeCopy,
  getBestiaryCategoryCopy,
  getBestiaryEntryCopy,
  getConfirmActionCopy,
  getLocalizedInteractablePrompt,
  getShopCopy,
  getShopOfferCopy,
  getShopSignLines,
  getSignpostLines,
  getStalkerJumpscarePhrases,
  getStalkerPrimaryPhrase,
  getTownAlleySignLines,
  getTownEntranceSignLines,
  hasStoredLanguage,
  isValidGameLanguage,
  LANGUAGE_STORAGE_KEY,
  loadStoredLanguage,
  localizeBadgeProgressLabel,
  localizeShopStatusLabel,
  saveStoredLanguage,
} from './i18n';
import {
  CELESTIAL_GRID_SIZE,
  LUNAR_PHASE_COUNT,
  paintPixelMoonBody,
  paintPixelMoonHalo,
  paintPixelSunBody,
  paintPixelSunHalo,
  resolveLunarPhaseForDay,
  resolveSunToneForElevation,
} from './celestialArt';
import {
  createInitialWakeCutsceneState,
  evaluateWakeCutscenePose,
  getWakeCutscenePhase,
  stepWakeCutscene,
  WAKE_BLINK_END,
  WAKE_CUTSCENE_TOTAL_DURATION,
  WAKE_SLEEP_DURATION,
  WAKE_STAND_POS,
} from './wakeCutscene';
import {
  BESTIARY_CATEGORIES,
  BESTIARY_ENTRIES,
  BESTIARY_ENTRY_BY_ID,
  BESTIARY_PAGE_CANVAS_HEIGHT,
  BESTIARY_PAGE_CANVAS_WIDTH,
  BESTIARY_PIXEL_FONT_FAMILY,
  BESTIARY_TOTAL_ENTRIES,
  BESTIARY_TOTAL_SPREADS,
  buildPhotoGalleryPinEntries,
  CAMERA_LENS_UPGRADES,
  CAMERA_WIDE_ANGLE_UPGRADES,
  clampBestiarySpread,
  clampCameraZoom,
  computePhotoGallerySlotLayouts,
  consumePolaroidShot,
  drawBestiarySpreadPages,
  drawCabinPhotoGalleryCanvas,
  ensureBestiaryPixelFontLoaded,
  evaluateCameraShotTargets,
  getBestiaryCategoryIndexRows,
  getBestiaryEntryForSpread,
  getBestiarySpreadForEntry,
  getCameraFovForZoom,
  getCameraZoomBounds,
  MAX_POLAROID_FILM_CARTRIDGES,
  MAX_SCENIC_POLAROID_PHOTOS,
  PHOTO_GALLERY_CANVAS_HEIGHT,
  PHOTO_GALLERY_CANVAS_WIDTH,
  PHOTO_GALLERY_MAX_SLOTS,
  POLAROID_FILM_CAPACITY,
  RECIPIENT_BESTIARY_ID_BY_NAME,
  registerBestiaryPhotoSubjects,
  reloadPolaroidFilmPack,
  resolveIndexCategoryClick,
  resolvePolaroidKeyXAction,
  sanitizePolaroidMemosMap,
  sanitizePolaroidMemoMeta,
  selectBestiaryCaptureTargets,
  SHOPKEEPER_BESTIARY_ID_BY_SHOP,
  stepCameraZoom,
  TOWN_BESTIARY_ID_BY_TOWN,
  findPhotoGalleryPinIndexAtPoint,
  formatDefaultPolaroidDateStamp,
  formatRealCalendarDateStamp,
  localizeScenicLabel,
  POLAROID_DATE_STAMP_MAX_LENGTH,
  POLAROID_HANDWRITING_FONT_FAMILY,
  POLAROID_MEMO_MAX_LENGTH,
} from './bestiary';
import {
  computePolaroidPrintStrapSidePoints,
  evaluatePolaroidRaiseChoreography,
  evaluateStudyPickupCameraSway,
  evaluateStudyPickupChoreography,
  POLAROID_PRINT_STRAP_SEGMENTS,
} from './viewmodel';
import {
  clampRecipeBookSpread,
  getRecipeBookCategoryIndexRows,
  getRecipeBookEntryCopy,
  getRecipeBookEntryForSpread,
  getRecipeBookLeftCardLabel,
  getRecipeBookPageSafeInsets,
  getRecipeBookRightPageModel,
  RECIPE_BOOK_CATEGORIES,
  RECIPE_BOOK_ENTRIES,
  RECIPE_BOOK_PAPER_INNER_BORDER_X_PCT,
  RECIPE_BOOK_PAPER_INNER_BORDER_Y_PCT,
  RECIPE_BOOK_SPINE_SHADE_PCT,
  RECIPE_BOOK_TOTAL_SPREADS,
  resolveRecipeIndexCategoryClick,
  resolveTwoStepBookToggle,
} from './recipeBook';
import { getOrderBoardEmptyPrompt } from './orderBoardLogic';

test('time cycle transitions across all 4 phases (Tarde, Anoitecer, Noite, Madrugada)', () => {
  assert.equal(getTimePhase(13.5), 'Tarde');
  assert.equal(getTimePhase(18.0), 'Anoitecer');
  assert.equal(getTimePhase(22.5), 'Noite');
  assert.equal(getTimePhase(1.5), 'Noite');
  assert.equal(getTimePhase(4.0), 'Madrugada');
  assert.equal(formatClock(13.5), '13:30');
  assert.equal(formatClock(24.5), '00:30');
});

test('dragonfly flight window opens at Anoitecer through Madrugada', () => {
  assert.equal(isDragonflyFlightWindow(START_HOUR), false);
  assert.equal(isDragonflyFlightWindow(17.6), true);
  assert.equal(isDragonflyFlightWindow(23.0), true);
  assert.equal(isDragonflyFlightWindow(4.5), true);
});

test('sleeping is allowed in late night / madrugada and atmosphere darkens at night', () => {
  assert.equal(canPlayerSleep(14.0), false);
  assert.equal(canPlayerSleep(22.5), true);
  assert.equal(canPlayerSleep(4.5), true);

  const tarde = computeAtmosphere(14.0);
  const noite = computeAtmosphere(23.0);
  assert.ok(noite.fogDensity > tarde.fogDensity);
  assert.ok(noite.lanternWarmth > tarde.lanternWarmth);
  assert.ok(noite.sunIntensity < tarde.sunIntensity);

  const stepped = advanceGameHour(23.9, 10, 0.1);
  assert.equal(stepped.wrappedDay, true);
  assert.ok(stepped.hourFloat < 2.0);
});

test('player spawns on flat cabin floor and walks unobstructed through front doorway (+Z)', () => {
  const colliders = createStaticColliders();
  const body: PlayerBodyState = {
    x: 0,
    y: groundHeightAt(0, 0),
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: Math.PI,
    pitch: 0,
    grounded: true,
    coyoteTimer: 0.1,
    jumpBufferTimer: 0,
    walkDistance: 0,
    isMounted: false,
  };

  for (let i = 0; i < 60; i++) {
    stepPlayerMovement(
      body,
      { forward: 1, strafe: 0, sprint: false, jumpJustPressed: false, jumpHeld: false, ascend: 0 },
      1 / 60,
      colliders,
      100
    );
  }
  assert.ok(body.z > 4.0, `Expected player to exit doorway cleanly (+Z), got z=${body.z}`);
});

test('cabin side wall blocks player penetration while jump elevates player', () => {
  const colliders = createStaticColliders();
  const body: PlayerBodyState = {
    x: -2.8,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: Math.PI / 2,
    pitch: 0,
    grounded: true,
    coyoteTimer: 0.1,
    jumpBufferTimer: 0,
    walkDistance: 0,
    isMounted: false,
  };

  let maxY = 0;
  for (let i = 0; i < 40; i++) {
    stepPlayerMovement(
      body,
      { forward: 1, strafe: 0, sprint: false, jumpJustPressed: i === 0, jumpHeld: i < 15, ascend: 0 },
      1 / 60,
      colliders,
      100
    );
    if (body.y > maxY) maxY = body.y;
  }

  assert.ok(body.x >= -3.25, `Player penetrated cabin left wall: x=${body.x}`);
  assert.ok(maxY > 0.8, `Expected jump to lift player off ground, got maxY=${maxY}`);
});

test('dragonfly mount flight raises altitude and moves smoothly', () => {
  const colliders = createStaticColliders();
  const body: PlayerBodyState = {
    x: 0,
    y: 1.5,
    z: 14,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: Math.PI,
    pitch: 0,
    grounded: false,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    walkDistance: 0,
    isMounted: true,
  };

  for (let i = 0; i < 30; i++) {
    stepPlayerMovement(
      body,
      { forward: 1, strafe: 0, sprint: true, jumpJustPressed: false, jumpHeld: false, ascend: 1 },
      1 / 60,
      colliders,
      100
    );
  }

  assert.ok(body.y > 3.0, `Expected mounted dragonfly altitude climb, got y=${body.y}`);
  assert.ok(body.z > 16.0, `Expected mounted dragonfly forward travel, got z=${body.z}`);
});

test('daily order board generates 3 distinct town orders and renews tags/recipients across days', () => {
  const day1 = createInitialDeliveries(1);
  const day2 = createOrdersForDay(2);
  assert.equal(day1.length, 3);
  assert.equal(day2.length, 3);
  assert.notEqual(day1[0].recipient, day2[0].recipient);
  assert.notEqual(day1[0].tag, day2[0].tag);
});

test('cauldron alchemy mixes 2 ingredients into requested potions or lantern oil', () => {
  const elixir = previewCraft('flor_orvalho', 'cogumelo_vidro');
  assert.equal(elixir.kind, 'order_potion');
  assert.equal(elixir.potionId, 'elixir_orvalho');

  const tonico = previewCraft('folha_cinza', 'cogumelo_vidro');
  assert.equal(tonico.kind, 'order_potion');
  assert.equal(tonico.potionId, 'tonico_nevoa');

  const essencia = previewCraft('flor_orvalho', 'folha_cinza');
  assert.equal(essencia.kind, 'order_potion');
  assert.equal(essencia.potionId, 'essencia_cinzas');

  const solarOil = previewCraft('oleo_luminoso', 'resina');
  assert.equal(solarOil.kind, 'lantern_oil');
  assert.ok((solarOil.oilFlaskGain ?? 0) >= 2);
});

test('lantern cycles strong -> low -> off and leaves faint ember when oil hits zero', () => {
  assert.equal(nextLanternMode('strong'), 'low');
  assert.equal(nextLanternMode('low'), 'off');
  assert.equal(nextLanternMode('off'), 'strong');

  const strong = getLanternLightProfile('strong', 80, 1.2, false);
  const low = getLanternLightProfile('low', 80, 1.2, false);
  const off = getLanternLightProfile('off', 80, 1.2, false);
  const ember = getLanternLightProfile('strong', 0, 1.2, false);

  assert.ok(strong.radius > low.radius && low.radius > off.radius);
  assert.ok(strong.oilDrainPerSec > low.oilDrainPerSec && off.oilDrainPerSec === 0);
  assert.equal(ember.effectiveState, 'ember');
  assert.ok(ember.intensity > 0 && ember.intensity < low.intensity);
});

test('forced dragonfly landing zones & crossroads fog scrambling work deterministically', () => {
  assert.equal(checkForcedLandingZone(0, 20), null);
  const townZone = checkForcedLandingZone(TOWN_A.x + 2, TOWN_A.z - 1);
  assert.ok(townZone !== null);
  const canopyZone = checkForcedLandingZone(-168, 162);
  assert.ok(canopyZone !== null);
  const fogZone = checkForcedLandingZone(0, 32);
  assert.ok(fogZone !== null);

  assert.equal(isInCrossroadsFog(0, 32), true);
  assert.equal(isInCrossroadsFog(0, 0), false);
  const scrambled = scrambleSignText('VILA DO MUSGO', 3);
  assert.notEqual(scrambled, 'VILA DO MUSGO');
});

test('night escalation increases monster count and speed as night deepens', () => {
  const dusk = computeNightEscalation(17.6, 1);
  const midnight = computeNightEscalation(24.0, 1);
  const dawn = computeNightEscalation(4.0, 1);
  assert.ok(midnight > dusk);
  assert.ok(dawn >= midnight);
  assert.ok(getActiveMonsterCount(dawn, 10) > getActiveMonsterCount(dusk, 10));
  assert.ok(getMonsterSpeedMultiplier(dawn) > getMonsterSpeedMultiplier(dusk));
});

test('Estátua de Musgo freezes in view cone and advances when unseen; Rastreador de Orvalho passes after 1.5s stillness', () => {
  const statue: MonsterSimState = {
    id: 'ms-1',
    archetype: 'moss_statue',
    homeX: 0,
    homeZ: 10,
    x: 0,
    z: 10,
    yaw: 0,
    state: 'idle',
    timer: 0,
    cooldown: 0,
    stillTimer: 0,
    stealProgress: 0,
    chargeVx: 0,
    chargeVz: 0,
  };

  // Player at (0, 0) looking directly at (0, 10) -> forward (0, 1)
  stepMonsterAI(
    statue,
    { x: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 2, lookDelta: 0, lanternState: 'strong', isMounted: false, inCabin: false, speedMult: 1 },
    0.5
  );
  assert.equal(statue.state, 'frozen');
  assert.equal(statue.z, 10);

  // Player looks away -> forward (0, -1) -> statue advances toward z=0
  stepMonsterAI(
    statue,
    { x: 0, z: 0, forwardX: 0, forwardZ: -1, speed: 2, lookDelta: 0, lanternState: 'strong', isMounted: false, inCabin: false, speedMult: 1 },
    0.5
  );
  assert.equal(statue.state, 'stalking');
  assert.ok(statue.z < 10);

  // Rastreador de Orvalho: stay still with low light for >= 1.5s -> passes harmlessly
  const dew: MonsterSimState = {
    ...statue,
    id: 'dt-1',
    archetype: 'dew_tracker',
    x: 0,
    z: 12,
  };
  let passed = false;
  for (let i = 0; i < 18; i++) {
    const ev = stepMonsterAI(
      dew,
      { x: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 0, lookDelta: 0, lanternState: 'low', isMounted: false, inCabin: false, speedMult: 1 },
      0.1
    );
    if (ev.dewPassedHarmlessly) passed = true;
  }
  assert.equal(passed, true);
  assert.equal(dew.state, 'passing');
});

test('Corredor de Espinhos telegraphs then dashes; Fada-Gralha steals in darkness and flees under strong light', () => {
  const runner: MonsterSimState = {
    id: 'tr-1',
    archetype: 'thorn_runner',
    homeX: 0,
    homeZ: 14,
    x: 0,
    z: 14,
    yaw: 0,
    state: 'idle',
    timer: 0,
    cooldown: 0,
    stillTimer: 0,
    stealProgress: 0,
    chargeVx: 0,
    chargeVz: 0,
  };

  const ev0 = stepMonsterAI(
    runner,
    { x: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 0, lookDelta: 0, lanternState: 'strong', isMounted: false, inCabin: false, speedMult: 1 },
    0.1
  );
  assert.equal(runner.state, 'telegraph');
  assert.ok(ev0.telegraphPan !== null);

  for (let i = 0; i < 15; i++) {
    stepMonsterAI(
      runner,
      { x: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 0, lookDelta: 0, lanternState: 'strong', isMounted: false, inCabin: false, speedMult: 1 },
      0.1
    );
  }
  assert.equal(runner.state, 'charging');
  assert.ok(runner.z < 14);

  const fairy: MonsterSimState = {
    ...runner,
    id: 'mf-1',
    archetype: 'magpie_fairy',
    x: 4,
    z: 4,
    state: 'idle',
    timer: 0,
  };
  let stole = false;
  for (let i = 0; i < 45; i++) {
    const ev = stepMonsterAI(
      fairy,
      { x: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 1, lookDelta: 0, lanternState: 'off', isMounted: false, inCabin: false, speedMult: 1 },
      0.1
    );
    if (ev.stoleItem) stole = true;
  }
  assert.equal(stole, true);

  // Reset and shine strong light directly at fairy -> flees
  fairy.cooldown = 0;
  fairy.state = 'stalking';
  fairy.x = 0;
  fairy.z = 5;
  const scareEv = stepMonsterAI(
    fairy,
    { x: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 0, lookDelta: 0, lanternState: 'strong', isMounted: false, inCabin: false, speedMult: 1 },
    0.1
  );
  assert.equal(scareEv.fairyScared, true);
  assert.equal(fairy.state, 'scared');
});

import { TOWN_A, TOWN_B, TOWN_C } from './alchemy';
import {
  computeDeliveryReward,
  createInitialConsumables,
  createInitialUpgrades,
  getCauldronBrewDurationMs,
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
  MAX_UPGRADE_LEVEL,
  OIL_BARREL_CARGO_COST,
  purchaseShopOffer,
  SHOP_CATALOG,
} from './townCatalog';

test('6 town shops deduct barkCoins, apply persistent upgrades, and reject invalid purchases', () => {
  assert.equal(Object.keys(SHOP_CATALOG).length, 6);
  let coins = 500;
  let upgrades = createInitialUpgrades();
  let consumables = createInitialConsumables();

  // Atelie de Lanternas -> lantern_capacity (cost 120)
  const r1 = purchaseShopOffer('lantern_atelier', 'lantern_capacity', coins, upgrades, consumables);
  assert.equal(r1.ok, true);
  coins = r1.barkCoins;
  upgrades = r1.upgrades;
  assert.equal(coins, 380);
  assert.equal(getMaxLanternOilForUpgrade(upgrades), 135);
  assert.ok(getLanternDrainMultiplier(upgrades) < 1);

  // Armazem de Bolsos -> bag_expansion (cost 140)
  const r2 = purchaseShopOffer('pocket_warehouse', 'bag_expansion', coins, upgrades, consumables);
  assert.equal(r2.ok, true);
  coins = r2.barkCoins;
  upgrades = r2.upgrades;
  assert.equal(coins, 240);
  assert.equal(getMaxIngredientStockForUpgrade(upgrades), 28);
  assert.equal(getMaxPotionsForUpgrade(upgrades), 6);

  // Banca de Mapas -> shortcut_chart (cost 160)
  const r3 = purchaseShopOffer('map_stall', 'shortcut_chart', coins, upgrades, consumables);
  assert.equal(r3.ok, true);
  coins = r3.barkCoins;
  upgrades = r3.upgrades;
  assert.equal(coins, 80);
  assert.equal(upgrades.mapShortcutsUnlocked, true);

  // Duplicate single-tier shortcut purchase rejected
  const r3Dup = purchaseShopOffer('map_stall', 'shortcut_chart', 300, upgrades, consumables);
  assert.equal(r3Dup.ok, false);

  // Insufficient funds rejected for Oficina da Libelula (cost 180, remaining coins 80)
  const rFail = purchaseShopOffer('dragonfly_workshop', 'wing_tuning', coins, upgrades, consumables);
  assert.equal(rFail.ok, false);

  // Succeeds with enough coins and increases flight modifiers
  const r4 = purchaseShopOffer('dragonfly_workshop', 'wing_tuning', 250, upgrades, consumables);
  assert.equal(r4.ok, true);
  assert.equal(r4.barkCoins, 70);
  const flightMods = getDragonflyFlightModifiers(r4.upgrades);
  assert.ok(flightMods.speedMult > 1 && flightMods.agilityMult > 1);

  // Botica de Viagem & Frascos e Rolhas consumables
  const r5 = purchaseShopOffer('flask_cork_shop', 'sound_flask', 50, r4.upgrades, consumables);
  assert.equal(r5.ok, true);
  assert.equal(r5.consumables.soundFlasks, 1);

  const r6 = purchaseShopOffer('travel_apothecary', 'fairy_sweets', 50, r5.upgrades, r5.consumables);
  assert.equal(r6.ok, true);
  assert.equal(r6.consumables.fairySweets, 1);
});

test('deliveries pay barkCoins with urgent bonus and dark-cute dialogue', () => {
  const orders = createOrdersForDay(2);
  const urgentOrder = orders.find((o) => o.tag === 'entrega urgente') ?? { ...orders[0], tag: 'entrega urgente' as const };
  const upgrades = createInitialUpgrades();

  const reward = computeDeliveryReward(urgentOrder, upgrades);
  assert.equal(reward.consumedSeal, false);
  assert.equal(reward.coins, 34);
  assert.ok(reward.coins <= 100);

  for (const order of orders) {
    const dlg = getRecipientDialogue(order);
    assert.ok(dlg.greeting.length > 10 && dlg.deliveredLine.length > 10);
  }
});

test('all 3 modular 4-block towns have unobstructed central streets and blocks repel collision', () => {
  const colliders = createStaticColliders();
  for (const town of [TOWN_A, TOWN_B, TOWN_C]) {
    // Walk straight north across central avenue x = town.x from z = town.z - 12 to town.z + 12
    const walker: PlayerBodyState = {
      x: town.x,
      y: groundHeightAt(town.x, town.z - 12),
      z: town.z - 12,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: Math.PI,
      pitch: 0,
      grounded: true,
      coyoteTimer: 0.1,
      jumpBufferTimer: 0,
      walkDistance: 0,
      isMounted: false,
    };
    for (let i = 0; i < 180; i++) {
      stepPlayerMovement(
        walker,
        { forward: 1, strafe: 0, sprint: true, jumpJustPressed: false, jumpHeld: false, ascend: 0 },
        1 / 60,
        colliders,
        100
      );
    }
    assert.ok(
      walker.z > town.z + 10,
      `Expected central street at (${town.x}, ${town.z}) to allow walking across, stopped at z=${walker.z}`
    );
  }
});

test('PS1 internal resolution & linear short-distance night fog parameters', () => {
  assert.deepEqual(computePs1InternalSize(1280, 720), { width: 426, height: 240 });
  assert.deepEqual(computePs1InternalSize(1440, 900), { width: 426, height: 240 });
  assert.deepEqual(computePs1InternalSize(1024, 768), { width: 320, height: 240 });
  assert.equal(computePs1InternalSize(390, 844).width, 240);

  const tarde = computeAtmosphere(14.0);
  const noite = computeAtmosphere(23.0);
  assert.ok(noite.fogNear < tarde.fogNear);
  assert.ok(noite.fogFar < tarde.fogFar);
  assert.ok(noite.fogFar <= 40);
});

test('garden beds start with 2 unlocked up to 6 max (6th = 500 coins) and take 3d unwatered / 2d watered', () => {
  const beds = createInitialGardenBeds();
  assert.equal(beds.length, MAX_GARDEN_BEDS);
  assert.equal(getUnlockedGardenBedCount(beds), INITIAL_UNLOCKED_GARDEN_BEDS);
  assert.equal(isGardenBedUnlocked(beds[0]), true);
  assert.equal(isGardenBedUnlocked(beds[1]), true);
  assert.equal(isGardenBedUnlocked(beds[2]), false);
  assert.equal(isGardenBedUnlocked(beds[5]), false);
  assert.equal(GARDEN_DRY_GROWTH_DAYS, 3);
  assert.equal(GARDEN_WATERED_GROWTH_DAYS, 2);

  // Locked beds cannot be planted until purchased
  assert.equal(plantSeedInBed(beds[2], 'flor_campo').ok, false);

  // Progressive unlock costs: 3rd=120, 4th=220, 5th=340, 6th=500
  let coins = 120 + 220 + 340 + 500;
  const paidCosts: number[] = [];
  for (let i = 2; i < MAX_GARDEN_BEDS; i++) {
    assert.equal(getNextGardenBedUpgradeCost(getUnlockedGardenBedCount(beds)), GARDEN_BED_UPGRADE_COSTS[i - 2]);
    const res = purchaseGardenBedUnlock(beds, beds[i].id, coins);
    assert.equal(res.ok, true);
    paidCosts.push(res.cost);
    coins = res.nextBarkCoins;
  }
  assert.deepEqual(paidCosts, [120, 220, 340, 500]);
  assert.equal(paidCosts[paidCosts.length - 1], 500);
  assert.equal(coins, 0);
  assert.equal(getUnlockedGardenBedCount(beds), 6);
  assert.equal(getNextGardenBedUpgradeCost(6), null);

  // Harvest bed 0 -> becomes empty
  const h = harvestGardenBed(beds[0]);
  assert.equal(h.ok, true);
  assert.equal(h.ingredientId, 'flor_orvalho');
  assert.equal(beds[0].stage, 'empty');

  // Plant a forest seed -> starts dry with 3 days remaining
  const p = plantSeedInBed(beds[0], 'cogumelo_vidro');
  assert.equal(p.ok, true);
  assert.equal(beds[0].stage, 'planted_dry');
  assert.equal(beds[0].nightsRemaining, 3);

  // Cannot water without the door watering can
  const wFail = waterGardenBed(beds[0], false);
  assert.equal(wFail.ok, false);
  assert.equal(beds[0].stage, 'planted_dry');

  // Unwatered path on unlocked bed[3]: takes 3 full days to mature
  assert.equal(plantSeedInBed(beds[3], 'folha_cinza').ok, true);
  assert.equal(advanceGardenBedNight(beds[3]), false);
  assert.equal(beds[3].stage, 'planted_dry');
  assert.equal(beds[3].nightsRemaining, 2);
  assert.equal(advanceGardenBedNight(beds[3]), false);
  assert.equal(beds[3].nightsRemaining, 1);
  assert.equal(advanceGardenBedNight(beds[3]), true);
  assert.equal(beds[3].stage, 'ready');
  assert.equal(beds[3].ingredientId, 'folha_cinza');

  // Watering bed[0] right after planting reduces wait from 3 days to 2 days
  const wOk = waterGardenBed(beds[0], true);
  assert.equal(wOk.ok, true);
  assert.equal(beds[0].stage, 'growing');
  assert.equal(beds[0].nightsRemaining, GARDEN_GROWTH_NIGHTS);

  // Night 1: still growing (1 day left)
  assert.equal(advanceGardenBedNight(beds[0]), false);
  assert.equal(beds[0].stage, 'growing');
  assert.equal(beds[0].nightsRemaining, 1);

  // Night 2: matures ready to harvest!
  assert.equal(advanceGardenBedNight(beds[0]), true);
  assert.equal(beds[0].stage, 'ready');
  assert.equal(beds[0].ingredientId, 'cogumelo_vidro');
});

test('mandatory packing bench converts loose potion into Caixa Embalada [Destino] and numbers deliveries', () => {
  const day1 = createOrdersForDay(1, 1);
  assert.deepEqual(day1.map((o) => o.orderNumber), [1, 2, 3]);
  const day2 = createOrdersForDay(2, 4);
  assert.deepEqual(day2.map((o) => o.orderNumber), [4, 5, 6]);

  const loose = createEmptyPotions();
  const boxes = createEmptyPackedBoxes();

  // Packing without loose potion fails
  const failPack = packPotionIntoBox(day1[0], loose, boxes);
  assert.equal(failPack.ok, false);

  // Pack loose Elixir de Orvalho -> Caixa Embalada [Clarabóia dos Cogumelos]
  loose.elixir_orvalho = 1;
  const okPack = packPotionIntoBox(day1[0], loose, boxes);
  assert.equal(okPack.ok, true);
  assert.equal(okPack.craftedPotions.elixir_orvalho, 0);
  assert.equal(okPack.packedBoxes.mushroom_skylight, 1);
  assert.equal(getPackedBoxLabel(day1[0].townName), 'Caixa Embalada [Clarabóia dos Cogumelos]');
});

test('oppressive night darkness enforces near-pitch-black ambient and close dark fog', () => {
  const noite = computeAtmosphere(23.5);
  assert.ok(noite.sunIntensity <= 0.08, `Expected oppressive night sunIntensity <= 0.08, got ${noite.sunIntensity}`);
  assert.ok(noite.hemiIntensity <= 0.08, `Expected oppressive night hemiIntensity <= 0.08, got ${noite.hemiIntensity}`);
  assert.ok(noite.fogFar <= 22, `Expected close dense night fogFar <= 22, got ${noite.fogFar}`);
  assert.ok(noite.fogNear <= 3.5);
});

test('long town routes span 600m+ with continuous obstacle-free road ground after removing road bridges', () => {
  for (const townId of ['mushroom_skylight', 'mirror_bridge', 'willow_root'] as const) {
    const len = getRouteLength(townId);
    assert.ok(len >= 600, `Expected long winding route for ${townId} (>= 600m), got ${len.toFixed(1)}m`);
  }

  assert.equal(NARROW_BRIDGES.length, 0);
  assert.equal(ROUTE_CROSSROADS.length, 0);

  // Former bridge midpoints along all 3 roads have smooth ground with zero ravine holes
  const formerBridgePairs: Array<[ { x: number; z: number }, { x: number; z: number } ]> = [
    [TOWN_ROUTES.mushroom_skylight[3], TOWN_ROUTES.mushroom_skylight[4]],
    [TOWN_ROUTES.mushroom_skylight[10], TOWN_ROUTES.mushroom_skylight[11]],
    [TOWN_ROUTES.mirror_bridge[3], TOWN_ROUTES.mirror_bridge[4]],
    [TOWN_ROUTES.mirror_bridge[10], TOWN_ROUTES.mirror_bridge[11]],
    [TOWN_ROUTES.willow_root[2], TOWN_ROUTES.willow_root[3]],
    [TOWN_ROUTES.willow_root[8], TOWN_ROUTES.willow_root[9]],
  ];
  for (const [p1, p2] of formerBridgePairs) {
    const mx = (p1.x + p2.x) * 0.5;
    const mz = (p1.z + p2.z) * 0.5;
    const gy = groundHeightAt(mx, mz);
    const fy = floorHeightAt(mx, mz);
    assert.ok(gy >= 0, `Expected continuous ground at former bridge (${mx}, ${mz}), got ${gy}`);
    assert.equal(fy, gy, `Expected floorHeightAt === groundHeightAt at (${mx}, ${mz})`);
  }

  // Walk straight across former bridge span without falling into a ravine or hitting invisible colliders
  const [pA, pB] = formerBridgePairs[0];
  const mx = (pA.x + pB.x) * 0.5;
  const mz = (pA.z + pB.z) * 0.5;
  const yaw = Math.atan2(pB.x - pA.x, pB.z - pA.z);
  const colliders = createStaticColliders();
  const dirX = Math.sin(yaw);
  const dirZ = Math.cos(yaw);
  const startX = mx - dirX * 7;
  const startZ = mz - dirZ * 7;
  const walker: PlayerBodyState = {
    x: startX,
    y: floorHeightAt(startX, startZ),
    z: startZ,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: Math.atan2(-dirX, -dirZ),
    pitch: 0,
    grounded: true,
    coyoteTimer: 0.1,
    jumpBufferTimer: 0,
    walkDistance: 0,
    isMounted: false,
  };
  for (let i = 0; i < 180; i++) {
    stepPlayerMovement(
      walker,
      { forward: 1, strafe: 0, sprint: false, jumpJustPressed: false, jumpHeld: false, ascend: 0 },
      1 / 60,
      colliders,
      100
    );
  }
  const distFromStart = Math.hypot(walker.x - startX, walker.z - startZ);
  assert.ok(distFromStart > 10, `Expected unobstructed crossing along continuous road, moved ${distFromStart.toFixed(2)}m`);
  assert.ok(walker.y >= -0.05, `Expected walker to stay on continuous road ground, got y=${walker.y}`);
});

test('route encounter director rolls 0 to 3 encounters per trip with silent suspense gaps', () => {
  let seed = 1337;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const countsSeen = new Set<number>();
  for (let i = 0; i < 200; i++) {
    const c = rollSingleTripEncounterCount(3, rng);
    assert.ok(c >= 0 && c <= 3, `Encounter count must be between 0 and 3, got ${c}`);
    countsSeen.add(c);

    const plan = generateRouteEncounterPlan(3, rng);
    for (const townId of ['mushroom_skylight', 'mirror_bridge', 'willow_root'] as const) {
      const slots = plan[townId];
      assert.ok(slots.length >= 0 && slots.length <= 3);
      for (let k = 1; k < slots.length; k++) {
        const gap = slots[k].triggerProgress - slots[k - 1].triggerProgress;
        assert.ok(gap >= 0.11, `Expected silent stretch between encounters (>=0.11), got ${gap.toFixed(3)}`);
      }
    }
  }
  assert.deepEqual([...countsSeen].sort(), [0, 1, 2, 3]);
});

test('progressive delivery scaling separates Entrega 1 (tutorial), Entrega 2 (uncanny), and Entrega 3+ (hostile + route exclusives)', () => {
  let seed = 9001;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  assert.equal(getDeliveryStage(1), 'tutorial');
  assert.equal(getDeliveryStage(2), 'uncanny');
  assert.equal(getDeliveryStage(3), 'hostile');

  // Entrega 1: zero hostile archetypes
  for (let i = 0; i < 40; i++) {
    const plan1 = generateRouteEncounterPlan(1, rng);
    for (const townId of ['mushroom_skylight', 'mirror_bridge', 'willow_root'] as const) {
      assert.ok(plan1[townId].length <= 1);
      for (const s of plan1[townId]) {
        assert.equal(isHostileArchetype(s.archetype), false);
        assert.equal(s.archetype, 'distant_silhouette');
      }
    }
  }

  // Entrega 2: strictly uncanny harmless archetypes, zero hostiles
  for (let i = 0; i < 40; i++) {
    const plan2 = generateRouteEncounterPlan(2, rng);
    for (const townId of ['mushroom_skylight', 'mirror_bridge', 'willow_root'] as const) {
      for (const s of plan2[townId]) {
        assert.equal(isHostileArchetype(s.archetype), false);
        assert.ok(UNCANNY_ARCHETYPES.includes(s.archetype));
      }
    }
  }

  // Entrega 3+: exclusive monsters only spawn on their corresponding town routes
  const seenExclusives = new Set<string>();
  for (let i = 0; i < 80; i++) {
    const plan3 = generateRouteEncounterPlan(4, rng);
    for (const townId of ['mushroom_skylight', 'mirror_bridge', 'willow_root'] as const) {
      assert.ok(plan3[townId].length <= 3);
      for (const s of plan3[townId]) {
        if (s.archetype === 'spore_crawler' || s.archetype === 'drowned_reflection' || s.archetype === 'vine_hanged') {
          assert.equal(s.archetype, ROUTE_EXCLUSIVE_MONSTER[townId]);
          seenExclusives.add(s.archetype);
        }
      }
    }
  }
  assert.deepEqual([...seenExclusives].sort(), ['drowned_reflection', 'spore_crawler', 'vine_hanged']);

  // Speed increases & reaction window shortens on deliveries 4-6
  assert.ok(getMonsterSpeedMultiplier(0.6, 6) > getMonsterSpeedMultiplier(0.6, 3));
  assert.ok(getReactionTimeMultiplier(6) < getReactionTimeMultiplier(3));
});

test('uncanny creatures react without dealing damage (gnome hides on gaze, tall eyes sink on stare, smooth watcher tilts head)', () => {
  const gnome = createMonsterSimState('gnome-1', 'peeking_gnome', 2, 14);
  const gEv = stepMonsterAI(
    gnome,
    { x: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 1, lookDelta: 0, lanternState: 'strong', isMounted: false, inCabin: false, speedMult: 1 },
    0.1
  );
  assert.equal(gnome.state, 'hiding');
  assert.equal(gEv.vanishedEerie, true);
  assert.equal(gEv.hitPlayer, false);

  const tall = createMonsterSimState('tall-1', 'tall_big_eyes', 0, 18);
  for (let i = 0; i < 28; i++) {
    const tEv = stepMonsterAI(
      tall,
      { x: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 0, lookDelta: 0, lanternState: 'low', isMounted: false, inCabin: false, speedMult: 1 },
      0.1
    );
    assert.equal(tEv.hitPlayer, false);
  }
  assert.equal(tall.state, 'sinking');

  const watcher = createMonsterSimState('watch-1', 'smooth_watcher', 4, 8);
  const wEv = stepMonsterAI(
    watcher,
    { x: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 2, lookDelta: 0, lanternState: 'strong', isMounted: false, inCabin: false, speedMult: 1 },
    0.4
  );
  assert.equal(wEv.hitPlayer, false);
  assert.notEqual(watcher.headTilt, 0);
});

test('shadow_puller freezes under gaze, grabs & drags into forest when looked away, and releases on strong light / struggle', () => {
  const puller = createMonsterSimState('sp-1', 'shadow_puller', 0, 5);
  // Looking directly at monster keeps it frozen
  stepMonsterAI(
    puller,
    {
      x: 0,
      z: 3,
      forwardX: 0,
      forwardZ: 1,
      speed: 2,
      lookDelta: 0,
      lanternState: 'low',
      isMounted: false,
      inCabin: false,
      speedMult: 1,
      reactionMult: 1,
      roadNearestX: 0,
      roadNearestZ: 3,
    },
    0.2
  );
  assert.equal(puller.state, 'frozen');

  // Turn away -> rushes & initiates pull into forest
  let startedPull = false;
  for (let i = 0; i < 16; i++) {
    const ev = stepMonsterAI(
      puller,
      {
        x: 0,
        z: 3,
        forwardX: 0,
        forwardZ: -1,
        speed: 1,
        lookDelta: 0,
        lanternState: 'low',
        isMounted: false,
        inCabin: false,
        speedMult: 1,
        reactionMult: 1,
        roadNearestX: -1,
        roadNearestZ: 3,
      },
      0.1
    );
    if (ev.startedPull) startedPull = true;
  }
  assert.equal(startedPull, true);
  assert.equal(puller.state, 'pulling');

  // Continuous drag damage + breaking free via strong light & struggle inputs
  let sawDamage = false;
  let brokeFree = false;
  for (let i = 0; i < 12; i++) {
    const ev = stepMonsterAI(
      puller,
      {
        x: 4,
        z: 3,
        forwardX: 1,
        forwardZ: 0,
        speed: 0,
        lookDelta: 0,
        lanternState: 'strong',
        isMounted: false,
        inCabin: false,
        speedMult: 1,
        struggleInput: i % 2 === 0,
      },
      0.1
    );
    if ((ev.pullDamage ?? 0) > 0) sawDamage = true;
    if (ev.brokeFree) brokeFree = true;
  }
  assert.equal(sawDamage, true);
  assert.equal(brokeFree, true);
});

test('route-exclusive monsters enforce mushroom slow-pass, mirror puddle/gaze pull, and willow lantern-off stealth', () => {
  // 1. Esporo-Rastejante stays idle when walking slowly, leaps when running fast nearby
  const spore = createMonsterSimState('sc-1', 'spore_crawler', 0, 5);
  stepMonsterAI(
    spore,
    { x: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 2.5, lookDelta: 0, lanternState: 'strong', isMounted: false, inCabin: false, speedMult: 1 },
    0.2
  );
  assert.equal(spore.state, 'idle');

  for (let i = 0; i < 6; i++) {
    stepMonsterAI(
      spore,
      { x: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 6.5, lookDelta: 0, lanternState: 'strong', isMounted: false, inCabin: false, speedMult: 1 },
      0.1
    );
  }
  assert.equal(spore.state, 'leaping');

  // 2. Reflexo Afogado pulls if player steps in puddle
  const drowned = createMonsterSimState('dr-1', 'drowned_reflection', 0, 6);
  const drEv = stepMonsterAI(
    drowned,
    {
      x: 0,
      z: 2,
      forwardX: 0,
      forwardZ: 1,
      speed: 3,
      lookDelta: 0,
      lanternState: 'strong',
      isMounted: false,
      inCabin: false,
      speedMult: 1,
      inPuddle: true,
      roadNearestX: -1,
      roadNearestZ: 2,
    },
    0.1
  );
  assert.equal(drEv.startedPull, true);
  assert.equal(drowned.state, 'pulling');

  // 3. Enforcado de Cipó descends & leaves player alone if lantern is off, pulls if lit
  const vine = createMonsterSimState('vh-1', 'vine_hanged', 0, 6);
  for (let i = 0; i < 12; i++) {
    const ev = stepMonsterAI(
      vine,
      { x: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 3, lookDelta: 0, lanternState: 'off', isMounted: false, inCabin: false, speedMult: 1 },
      0.1
    );
    assert.equal(ev.startedPull ?? false, false);
  }
  assert.ok((vine.hangHeight ?? 4) < 3.8);

  let vinePulled = false;
  for (let i = 0; i < 10; i++) {
    const ev = stepMonsterAI(
      vine,
      { x: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 3, lookDelta: 0, lanternState: 'strong', isMounted: false, inCabin: false, speedMult: 1 },
      0.1
    );
    if (ev.startedPull) vinePulled = true;
  }
  assert.equal(vinePulled, true);
});

test('MAX_OIL_FLASKS caps oil at 2/2 in shops; all 5 town upgrades level 1-3 and hit MÁXIMO; rare city ingredients work', () => {
  let upgrades = createInitialUpgrades();
  const consumables = createInitialConsumables();

  assert.equal(MAX_OIL_FLASKS, 2);
  assert.equal(MAX_UPGRADE_LEVEL, 3);
  assert.equal(getMaxIngredientStockForUpgrade(upgrades), 18);
  assert.equal(getMaxOilFlasksForUpgrade(upgrades), 2);
  assert.equal(getMaxHealthForUpgrade(upgrades), 100);
  assert.equal(getCauldronBrewDurationMs(upgrades), 1800);
  assert.equal(getCauldronExtraBottleChance(upgrades), 0);
  assert.equal(hasFragileProtection(upgrades), false);

  // Buying oil succeeds at 1/2 and is blocked at 2/2 across cities
  const oilOk = purchaseShopOffer('lantern_atelier', 'atelier_oil_refill', 100, upgrades, consumables, {
    oilFlasks: 1,
    maxOilFlasks: MAX_OIL_FLASKS,
  });
  assert.equal(oilOk.ok, true);
  assert.equal(oilOk.oilFlasksGain, 1);

  for (const [shopId, offerId] of [
    ['lantern_atelier', 'atelier_oil_refill'],
    ['flask_cork_shop', 'mirror_oil_refill'],
    ['travel_apothecary', 'willow_oil_refill'],
  ] as const) {
    const oilBlocked = purchaseShopOffer(shopId, offerId, 100, upgrades, consumables, {
      oilFlasks: 2,
      maxOilFlasks: MAX_OIL_FLASKS,
    });
    assert.equal(oilBlocked.ok, false);
    assert.match(oilBlocked.message, /2\/2/);
  }

  // All 5 upgrades reach level 3 (MÁXIMO) and reject level 4
  const upgradePurchases: Array<[keyof typeof SHOP_CATALOG, string]> = [
    ['lantern_atelier', 'lantern_capacity'],
    ['pocket_warehouse', 'bag_expansion'],
    ['dragonfly_workshop', 'wing_tuning'],
    ['pocket_warehouse', 'reinforced_cloak'],
    ['flask_cork_shop', 'copper_cauldron'],
  ];
  let coins = 10000;
  for (const [shopId, offerId] of upgradePurchases) {
    for (let lvl = 1; lvl <= 3; lvl++) {
      const res = purchaseShopOffer(shopId, offerId, coins, upgrades, consumables);
      assert.equal(res.ok, true, `Expected ${offerId} lv ${lvl} to succeed`);
      coins = res.barkCoins;
      upgrades = res.upgrades;
    }
    const maxCheck = purchaseShopOffer(shopId, offerId, coins, upgrades, consumables);
    assert.equal(maxCheck.ok, false, `Expected ${offerId} lv 4 to reject at MÁXIMO`);
    const offer = SHOP_CATALOG[shopId].offers.find((o) => o.id === offerId)!;
    assert.equal(offer.statusLabel(upgrades, consumables), 'MÁXIMO');
  }

  // Verify max-level benefits across all 5 upgrades
  assert.equal(getMaxOilFlasksForUpgrade(upgrades), 2);
  assert.equal(getMaxIngredientStockForUpgrade(upgrades), 48);
  assert.equal(getMaxHealthForUpgrade(upgrades), 175);
  assert.equal(getCauldronBrewDurationMs(upgrades), 600);
  assert.equal(getCauldronExtraBottleChance(upgrades), 0.6);

  const baseLantern = getLanternLightProfile('strong', 100, 1, false, 1, 0);
  const maxLantern = getLanternLightProfile('strong', 100, 1, false, 1, 3);
  assert.ok(maxLantern.radius > baseLantern.radius);
  assert.ok(getLanternDrainMultiplier(upgrades) < 0.6);

  const tunedMods = getDragonflyFlightModifiers(upgrades);
  assert.ok(tunedMods.speedMult >= 1.75);
  assert.equal(tunedMods.maxAltitude, DRAGONFLY_MAX_FLY_HEIGHT);

  // Exclusive rare ingredients (1 per city) + cauldron catalyst recipes
  for (const [shopId, offerId, ingId] of [
    ['lantern_atelier', 'rare_esporo_dourado', 'esporo_dourado'],
    ['flask_cork_shop', 'rare_lagrima_espelho', 'lagrima_espelho'],
    ['travel_apothecary', 'rare_seiva_salgueiro', 'seiva_salgueiro'],
  ] as const) {
    const rareBuy = purchaseShopOffer(shopId, offerId, 200, upgrades, consumables, {
      ingredientsCount: 10,
      maxIngredients: 48,
    });
    assert.equal(rareBuy.ok, true);
    assert.equal(rareBuy.ingredientGain?.id, ingId);
  }
  assert.equal(previewCraft('esporo_dourado', 'flor_orvalho').potionId, 'elixir_orvalho');
  assert.equal(previewCraft('lagrima_espelho', 'cogumelo_vidro').potionId, 'tonico_nevoa');
  assert.equal(previewCraft('seiva_salgueiro', 'folha_cinza').potionId, 'essencia_cinzas');

  // Loja de Frascos e Rolhas: sturdy_seal -> reinforced boxes prevent fall/pull breakage
  const sealRes = purchaseShopOffer('flask_cork_shop', 'sturdy_seal', 100, upgrades, consumables);
  assert.equal(sealRes.ok, true);
  assert.equal(hasFragileProtection(sealRes.upgrades), true);

  // Canopy-bounded altitude cap works smoothly in stepPlayerMovement
  const colliders = createStaticColliders();
  const baseFloor = floorHeightAt(0, 20);
  const flyer: PlayerBodyState = {
    x: 0,
    y: baseFloor + 2.0,
    z: 20,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: Math.PI,
    pitch: 0,
    grounded: false,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    walkDistance: 0,
    isMounted: true,
  };
  let sawCeilingHit = false;
  for (let i = 0; i < 120; i++) {
    const stepRes = stepPlayerMovement(
      flyer,
      {
        forward: 0,
        strafe: 0,
        sprint: false,
        jumpJustPressed: false,
        jumpHeld: false,
        ascend: 1,
        dragonflySpeedMult: tunedMods.speedMult,
        dragonflyAgilityMult: tunedMods.agilityMult,
        dragonflyMaxAltitude: tunedMods.maxAltitude,
      },
      1 / 60,
      colliders,
      100
    );
    if (stepRes.hitCeiling) sawCeilingHit = true;
  }
  const relAlt = flyer.y - floorHeightAt(flyer.x, flyer.z);
  assert.equal(sawCeilingHit, true);
  assert.ok(
    relAlt <= DRAGONFLY_MAX_FLY_HEIGHT + 0.05 && relAlt >= DRAGONFLY_MAX_FLY_HEIGHT - 0.3,
    `Expected dragonfly to level out smoothly at maxFlyHeight (~${DRAGONFLY_MAX_FLY_HEIGHT}m), got ${relAlt.toFixed(2)}m`
  );
  assert.ok(flyer.vy <= 0.5, `Expected upward velocity to taper smoothly near ceiling, got vy=${flyer.vy}`);
});

test('cabin potion shelf stores and retrieves potions between backpack and shelf inventory', () => {
  let backpack = { ...createEmptyPotions(), elixir_orvalho: 2, tonico_nevoa: 1 };
  let shelf = createEmptyPotions();

  const s1 = storePotionInShelf('elixir_orvalho', backpack, shelf);
  assert.equal(s1.ok, true);
  backpack = s1.craftedPotions;
  shelf = s1.shelfPotions;
  assert.equal(backpack.elixir_orvalho, 1);
  assert.equal(shelf.elixir_orvalho, 1);

  const sFail = storePotionInShelf('essencia_cinzas', backpack, shelf);
  assert.equal(sFail.ok, false);

  const t1 = takePotionFromShelfInventory('elixir_orvalho', backpack, shelf);
  assert.equal(t1.ok, true);
  assert.equal(t1.craftedPotions.elixir_orvalho, 2);
  assert.equal(t1.shelfPotions.elixir_orvalho, 0);

  const tFail = takePotionFromShelfInventory('elixir_orvalho', t1.craftedPotions, t1.shelfPotions);
  assert.equal(tFail.ok, false);
});

test('grab escape resistance bar decays without mashing, releases with pushback on rapid presses, and monsters dissolve after 120s', () => {
  // 1. Grabbed by Estátua de Musgo -> bar decays down toward 0 when player stops pressing E/Space
  const statue = createMonsterSimState('ms-grab', 'moss_statue', 0, 1.2);
  const grabEv = stepMonsterAI(
    statue,
    { x: 0, z: 0, forwardX: 0, forwardZ: -1, speed: 0, lookDelta: 0, lanternState: 'low', isMounted: false, inCabin: false, speedMult: 1 },
    0.1
  );
  assert.equal(grabEv.startedPull, true);
  assert.equal(statue.state, 'pulling');

  // Stop pressing -> bar decays to 0 and never auto-releases
  for (let i = 0; i < 20; i++) {
    const ev = stepMonsterAI(
      statue,
      { x: 0, z: 0, forwardX: 0, forwardZ: -1, speed: 0, lookDelta: 0, lanternState: 'low', isMounted: false, inCabin: false, speedMult: 1, struggleInput: false },
      0.1
    );
    assert.equal(ev.brokeFree ?? false, false);
  }
  assert.equal(statue.struggleProgress, 0);

  // Rapid button mashing [E]/[Space] fills resistance bar and pushes monster back
  let escaped = false;
  let pushDirX = 0;
  for (let i = 0; i < 8; i++) {
    const ev = stepMonsterAI(
      statue,
      { x: 0, z: 0, forwardX: 0, forwardZ: -1, speed: 0, lookDelta: 0, lanternState: 'low', isMounted: false, inCabin: false, speedMult: 1, struggleInput: true },
      0.05
    );
    if (ev.brokeFree) {
      escaped = true;
      pushDirX = ev.pushBackDirX ?? 0;
    }
  }
  assert.equal(escaped, true);
  assert.equal(statue.state, 'recover');
  assert.ok(Math.hypot(statue.x, statue.z) > 4.5, 'Monster should be pushed back on break free');
  assert.notEqual(pushDirX, 0);

  // 2. Active monster dissolves into fog after MONSTER_MAX_ACTIVE_SECONDS (120s)
  assert.equal(MONSTER_MAX_ACTIVE_SECONDS, 120);
  const runner = createMonsterSimState('tr-timeout', 'thorn_runner', 0, 40);
  const preEv = stepMonsterAI(
    runner,
    { x: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 0, lookDelta: 0, lanternState: 'low', isMounted: false, inCabin: false, speedMult: 1 },
    119.5
  );
  assert.equal(preEv.startedDissolve ?? false, false);

  const dissolveEv = stepMonsterAI(
    runner,
    { x: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 0, lookDelta: 0, lanternState: 'low', isMounted: false, inCabin: false, speedMult: 1 },
    0.6
  );
  assert.equal(dissolveEv.startedDissolve, true);
  assert.equal(runner.state, 'dissolving');

  const endEv = stepMonsterAI(
    runner,
    { x: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 0, lookDelta: 0, lanternState: 'low', isMounted: false, inCabin: false, speedMult: 1 },
    1.7
  );
  assert.equal(endEv.dissolvedTimeout, true);
  assert.equal(runner.state, 'passing');
});

test('daytime forest wildlife spawns all 7 species safely in forest clearings away from cabin and tree trunks', () => {
  let seed = 77;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const obstacles = [
    { x: -18, z: 18, radius: 1.1 },
    { x: 22, z: 24, radius: 1.0 },
    { x: 0, z: 42, radius: 1.2 },
  ];
  const placements = generateForestFaunaPlacements(obstacles, rng);
  assert.ok(placements.length >= 45, `Expected enriched wildlife population >= 45, got ${placements.length}`);

  const seenSpecies = new Set<FaunaSpecies>();
  for (const p of placements) {
    seenSpecies.add(p.species);
    assert.equal(p.biome, FAUNA_BIOME_BY_SPECIES[p.species]);
    const distCabin = Math.hypot(p.x - CABIN_CENTER.x, p.z - CABIN_CENTER.z);
    const distPier = Math.hypot(p.x - PIER_CENTER.x, p.z - PIER_CENTER.z);
    assert.ok(distCabin >= 17.0, `Animal ${p.id} spawned too close to cabin (${distCabin.toFixed(1)}m)`);
    assert.ok(distPier >= 11.0, `Animal ${p.id} spawned too close to pier (${distPier.toFixed(1)}m)`);
    assert.ok(distanceToAnyRoad(p.x, p.z) >= 3.1, `Animal ${p.id} spawned too close to dry trail`);

    const water = getWaterProximity(p.x, p.z);
    if (p.species === 'frog') {
      assert.equal(p.biome, 'water_bank');
      assert.equal(water.insideWater, false, `Frog ${p.id} spawned submerged in water`);
      assert.ok(
        water.edgeDist >= 0.6 && water.edgeDist <= 4.3,
        `Frog ${p.id} spawned far from water bank (${water.edgeDist.toFixed(2)}m)`
      );
    } else {
      assert.equal(water.insideWater, false, `Animal ${p.id} spawned inside water`);
      assert.ok(water.edgeDist >= 2.0, `Animal ${p.id} spawned too close to deep water`);
    }

    for (const ob of obstacles) {
      const distOb = Math.hypot(p.x - ob.x, p.z - ob.z);
      assert.ok(distOb >= ob.radius + 1.8, `Animal ${p.id} clipped obstacle (${distOb.toFixed(2)}m)`);
    }
    assert.ok(FAUNA_SPECIES_META[p.species].label.length > 0);
  }

  for (const required of ['fox', 'deer', 'owl', 'boar', 'beetle', 'frog', 'rabbit', 'squirrel'] as FaunaSpecies[]) {
    assert.ok(seenSpecies.has(required), `Missing forest fauna species: ${required}`);
  }
});

test('mounted dragonfly slides smoothly on trunk/wall colliders, ceiling, and ground skim without auto-dismounting, and enforces safe dismount altitude', () => {
  const colliders = [
    ...createStaticColliders(),
    { minX: -1, maxX: 1, minZ: 28, maxZ: 30, maxY: 12 }, // Simulated tree trunk directly ahead
  ];
  const body: PlayerBodyState = {
    x: 0.2,
    y: floorHeightAt(0.2, 24) + 3.0,
    z: 24,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: Math.PI, // Facing +Z toward trunk
    pitch: 0,
    grounded: false,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    walkDistance: 0,
    isMounted: true,
  };

  // Fly straight into trunk collider & climb into ceiling: must stay mounted, slide around trunk, and stay below canopy
  for (let i = 0; i < 180; i++) {
    stepPlayerMovement(
      body,
      { forward: 1, strafe: 0.2, sprint: true, jumpJustPressed: false, jumpHeld: false, ascend: 1, dragonflyMaxAltitude: DRAGONFLY_MAX_FLY_HEIGHT },
      1 / 60,
      colliders,
      100
    );
    assert.equal(body.isMounted, true);
  }
  assert.equal(canSafelyDismount(body.x, body.y, body.z), false);
  assert.ok(body.y <= floorHeightAt(body.x, body.z) + DRAGONFLY_MAX_FLY_HEIGHT + 0.05);

  // Dive down into ground skim: must stay mounted, clamp safely above ground, and allow safe dismount
  for (let i = 0; i < 180; i++) {
    stepPlayerMovement(
      body,
      { forward: 1, strafe: 0, sprint: false, jumpJustPressed: false, jumpHeld: false, ascend: -1, dragonflyMaxAltitude: 26 },
      1 / 60,
      colliders,
      100
    );
    assert.equal(body.isMounted, true);
  }
  const alt = body.y - floorHeightAt(body.x, body.z);
  assert.ok(alt >= 0.85 && alt <= SAFE_DISMOUNT_ALTITUDE);
  assert.equal(canSafelyDismount(body.x, body.y, body.z), true);
});

test('Mural de Pedidos allows only 1 active contract at a time and packing bench locks to selected order', () => {
  const day1 = createOrdersForDay(1, 1);
  const loose = {
    ...createEmptyPotions(),
    elixir_orvalho: 1,
    tonico_nevoa: 1,
  };
  let boxes = createEmptyPackedBoxes();

  // Cannot pack before choosing an active contract on the Mural
  const packWithoutContract = packPotionIntoBox(day1[0], loose, boxes, null);
  assert.equal(packWithoutContract.ok, false);

  // Select 1st order as active contract
  const sel1 = selectOrderContract(day1[0].id, null, day1, boxes, null);
  assert.equal(sel1.ok, true);
  assert.equal(sel1.activeContractOrderId, day1[0].id);

  // Attempting to select a 2nd order while 1st contract is active is blocked with warning
  const sel2Blocked = selectOrderContract(day1[1].id, sel1.activeContractOrderId, day1, boxes, null);
  assert.equal(sel2Blocked.ok, false);
  assert.equal(sel2Blocked.activeContractOrderId, day1[0].id);
  assert.equal(sel2Blocked.message, 'Conclua ou embale sua entrega atual primeiro.');

  // Packing a non-selected order potion is rejected even if potion exists
  const packWrongOrder = packPotionIntoBox(day1[1], loose, boxes, sel1.activeContractOrderId);
  assert.equal(packWrongOrder.ok, false);

  // Packing the active contract potion succeeds
  const packActive = packPotionIntoBox(day1[0], loose, boxes, sel1.activeContractOrderId);
  assert.equal(packActive.ok, true);
  boxes = packActive.packedBoxes;
  assert.equal(boxes.mushroom_skylight, 1);

  // Even if activeContractOrderId were cleared while a packed box exists, accepting another contract stays blocked
  const selWhileBoxPacked = selectOrderContract(day1[1].id, null, day1, boxes, null);
  assert.equal(selWhileBoxPacked.ok, false);
  assert.equal(selWhileBoxPacked.message, 'Conclua ou embale sua entrega atual primeiro.');
});

test('twisted trees and canopy arches chain trunk segments, branches, and canopies without floating gaps', () => {
  const tree = buildTwistedTreeGeometries();
  const { seg1, seg2, seg3, limbL, limbR, limbBack } = tree.segments;

  // Trunk chain: each next segment starts embedded into the previous segment's real tip
  assert.ok(seg2.start.distanceTo(seg1.tip) <= 0.25, 'seg2 base must connect to seg1 tip');
  assert.ok(seg3.start.distanceTo(seg2.tip) <= 0.25, 'seg3 base must connect to seg2 tip');

  // Helper: distance from point p to segment centerline [a, b]
  const distToSegmentAxis = (p: { x: number; y: number; z: number }, a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) => {
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const abz = b.z - a.z;
    const lenSq = abx * abx + aby * aby + abz * abz;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.y - a.y) * aby + (p.z - a.z) * abz) / lenSq));
    return {
      t,
      dist: Math.hypot(p.x - (a.x + abx * t), p.y - (a.y + aby * t), p.z - (a.z + abz * t)),
    };
  };

  // Branches must start strictly inside their parent trunk segment's radius
  const lCheck = distToSegmentAxis(limbL.start, seg2.start, seg2.tip);
  assert.ok(lCheck.t > 0.2 && lCheck.t < 0.95);
  assert.ok(lCheck.dist < seg2.radiusAt(lCheck.t), 'limbL base must sit inside seg2');

  const rCheck = distToSegmentAxis(limbR.start, seg3.start, seg3.tip);
  assert.ok(rCheck.t > 0.1 && rCheck.t < 0.95);
  assert.ok(rCheck.dist < seg3.radiusAt(rCheck.t), 'limbR base must sit inside seg3');

  const bCheck = distToSegmentAxis(limbBack.start, seg3.start, seg3.tip);
  assert.ok(bCheck.t > 0.2 && bCheck.t < 0.95);
  assert.ok(bCheck.dist < seg3.radiusAt(bCheck.t), 'limbBack base must sit inside seg3');

  // Every canopy crown must anchor right onto its segment/branch tip with slight overlap
  assert.equal(tree.canopies.length, 4);
  for (const c of tree.canopies) {
    assert.ok(c.center.distanceTo(c.sourceTip) <= 0.65, 'Canopy crown must anchor onto branch/trunk tip');
  }

  Object.values(tree.segments).forEach((s) => s.geometry.dispose());
  tree.trunkGeometry.dispose();
  tree.foliageGeometry.dispose();

  // Canopy arch side connects limb inside trunk and anchors foliage on both tips
  const arch = buildCanopyArchSide(1, 0.2);
  const archLimbCheck = distToSegmentAxis(arch.archLimb.start, arch.trunk.start, arch.trunk.tip);
  assert.ok(archLimbCheck.dist < arch.trunk.radiusAt(archLimbCheck.t));
  assert.ok(arch.trunkCrownCenter.distanceTo(arch.trunk.tip) <= 0.45);
  assert.ok(arch.limbCrownCenter.distanceTo(arch.archLimb.tip) <= 0.5);
  arch.trunk.geometry.dispose();
  arch.archLimb.geometry.dispose();
});

test('watering can can be picked up, returned to its porch stand, and picked up again anytime', () => {
  const pickup1 = interactWateringCanSpot(false);
  assert.equal(pickup1.action, 'picked_up');
  assert.equal(pickup1.hasWateringCan, true);

  const returned = interactWateringCanSpot(pickup1.hasWateringCan);
  assert.equal(returned.action, 'returned');
  assert.equal(returned.hasWateringCan, false);

  const pickup2 = interactWateringCanSpot(returned.hasWateringCan);
  assert.equal(pickup2.action, 'picked_up');
  assert.equal(pickup2.hasWateringCan, true);
});

test('wide open wooden bridges allow unobstructed mounted dragonfly flight along all 3 town routes', () => {
  assert.equal(
    CANOPY_LANDING_ZONES.some((z) => z.id.startsWith('canopy-bridge-')),
    false,
    'Bridges must not have closed-canopy landing blocks'
  );

  for (const b of NARROW_BRIDGES) {
    assert.ok(b.width >= 6.4, `Expected wide open bridge (>= 6.4m) for ${b.id}, got ${b.width}`);
    assert.ok(b.length >= 18, `Expected full-span bridge (>= 18m) for ${b.id}, got ${b.length}`);
    const perpX = Math.cos(b.yaw);
    const perpZ = -Math.sin(b.yaw);
    for (const lat of [-2.8, 0, 2.8]) {
      const y = floorHeightAt(b.x + perpX * lat, b.z + perpZ * lat);
      assert.ok(y >= b.deckY - 0.05, `Bridge ${b.id} deck must support lateral offset ${lat}`);
    }
  }

  // Canopy arch overhead limbs sit high enough not to clip low-flying dragonfly (~4-5m)
  const arch = buildCanopyArchSide(1, 0);
  assert.ok(arch.archLimb.tip.y >= 7.0, `Expected high canopy arch limb (>= 7m), got ${arch.archLimb.tip.y}`);
  arch.trunk.geometry.dispose();
  arch.archLimb.geometry.dispose();

  // Simulate mounted dragonfly flight along trunk + all 3 town routes into town centers without static collider obstruction
  const colliders = createStaticColliders();
  const townCenters = {
    mushroom_skylight: TOWN_A,
    mirror_bridge: TOWN_B,
    willow_root: TOWN_C,
  } as const;
  for (const townId of ['mushroom_skylight', 'mirror_bridge', 'willow_root'] as const) {
    const fullPath = [...TRUNK_PATH.slice(1), ...TOWN_ROUTES[townId], townCenters[townId]];
    const rider: PlayerBodyState = {
      x: fullPath[0].x,
      y: floorHeightAt(fullPath[0].x, fullPath[0].z) + 3.2,
      z: fullPath[0].z,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: 0,
      pitch: 0,
      grounded: false,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      walkDistance: 0,
      isMounted: true,
    };

    for (let i = 1; i < fullPath.length; i++) {
      const target = fullPath[i];
      let reached = false;
      for (let step = 0; step < 360; step++) {
        const dx = target.x - rider.x;
        const dz = target.z - rider.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 2.2) {
          reached = true;
          break;
        }
        rider.yaw = Math.atan2(-dx, -dz);
        stepPlayerMovement(
          rider,
          { forward: 1, strafe: 0, sprint: true, jumpJustPressed: false, jumpHeld: false, ascend: 0 },
          1 / 60,
          colliders,
          100
        );
      }
      assert.ok(reached, `Dragonfly got blocked before waypoint ${i} (${target.x}, ${target.z}) on ${townId}`);
    }
  }
});

test('mounted dragonfly pose stays ahead/below FPP camera without near-plane clipping and takeoff sanitizes invalid coordinates', () => {
  const colliders = createStaticColliders();

  // 1. Corrupted / out-of-bounds / underground takeoff state is sanitized into valid playable coordinates
  const badBody: PlayerBodyState = {
    x: Number.NaN,
    y: -50,
    z: 9999,
    vx: Number.NaN,
    vy: Number.NEGATIVE_INFINITY,
    vz: Number.NaN,
    yaw: Number.NaN,
    pitch: 0,
    grounded: true,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    walkDistance: 0,
    isMounted: false,
  };
  sanitizeMountedTakeoffState(badBody, colliders, 1.15, 26);

  assert.equal(badBody.isMounted, true);
  assert.equal(badBody.grounded, false);
  assert.ok(Number.isFinite(badBody.x) && Number.isFinite(badBody.y) && Number.isFinite(badBody.z));
  assert.ok(Number.isFinite(badBody.vx) && Number.isFinite(badBody.vy) && Number.isFinite(badBody.vz));
  assert.ok(Math.hypot(badBody.x, badBody.z) <= WORLD_RADIUS - 6 + 0.001);
  assert.ok(badBody.y >= floorHeightAt(badBody.x, badBody.z) + 2.0);

  // 2. Mounted dragonfly pose positions the model ahead/below camera with safe near-plane clearance
  const body: PlayerBodyState = {
    x: PIER_CENTER.x,
    y: floorHeightAt(PIER_CENTER.x, PIER_CENTER.z) + 3.0,
    z: PIER_CENTER.z,
    vx: 0,
    vy: 3.0,
    vz: -10,
    yaw: Math.PI * 0.25,
    pitch: 0,
    grounded: false,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    walkDistance: 0,
    isMounted: true,
  };
  const pose = computeMountedDragonflyPose(body, 1.25, 0.08);
  assert.ok(Number.isFinite(pose.x) && Number.isFinite(pose.y) && Number.isFinite(pose.z));
  assert.equal(pose.scale, DRAGONFLY_MOUNT_SCALE);
  assert.ok(pose.scale >= 1.0, 'Dragonfly model must stay at full size without shrinking');

  const camY = body.y + PLAYER_MOUNT_EYE_HEIGHT;
  const forwardX = -Math.sin(body.yaw);
  const forwardZ = -Math.cos(body.yaw);
  const relForward = (pose.x - body.x) * forwardX + (pose.z - body.z) * forwardZ;
  const relY = pose.y - camY;

  assert.ok(Math.abs(relForward - DRAGONFLY_MOUNT_FORWARD_OFFSET) < 0.001);
  assert.ok(relY < 0, 'Dragonfly origin must sit below first-person eye level');
  assert.ok(Math.abs(relY - (DRAGONFLY_MOUNT_Y_OFFSET - PLAYER_MOUNT_EYE_HEIGHT)) <= 0.05);

  // Camera sits forward over the thorax/saddle behind the neck, keeping the head in the lower viewport border
  const headForward = relForward + 0.85 * pose.scale;
  const headTopRelY = relY + 0.6 * pose.scale;
  assert.ok(headForward > 0.8, 'Dragonfly head must stay ahead of camera');
  assert.ok(
    headTopRelY / headForward < -0.35,
    'Dragonfly head must sit low below the center sightline so the road ahead stays clear'
  );

  // Saddle top-back edge (~z=-0.575, y=+0.57 scaled) must clear CAMERA_NEAR_PLANE safely
  const closestSaddleForward = relForward - 0.575 * pose.scale;
  const closestSaddleDy = relY + 0.57 * pose.scale;
  const distToCamera = Math.hypot(closestSaddleForward, closestSaddleDy);
  assert.ok(
    distToCamera > CAMERA_NEAR_PLANE * 5,
    `Closest dragonfly mesh (${distToCamera.toFixed(3)}m) must stay well clear of camera near plane (${CAMERA_NEAR_PLANE}m)`
  );
});

test('HUD delivery tracker transitions cleanly through states 0 -> 1 -> 2 -> 3 -> 4 and resets after sleep', () => {
  const deliveries = createOrdersForDay(1, 1);
  const firstOrder = deliveries[0];

  // Estado 0: Sem contrato selecionado
  const s0 = getDeliveryHudStatus({
    activeContractOrderId: null,
    deliveries,
    ingredients: createEmptyIngredients(),
    craftedPotions: createEmptyPotions(),
    packedBoxes: createEmptyPackedBoxes(),
  });
  assert.equal(s0.state, 0);
  assert.equal(s0.contractLine, '');
  assert.equal(s0.stepLine, '');

  // Estado 1: Contrato aceito, antes de fazer a poção (com progresso de coleta)
  const s1Partial = getDeliveryHudStatus({
    activeContractOrderId: firstOrder.id,
    deliveries,
    ingredients: { ...createEmptyIngredients(), flor_orvalho: 1 },
    craftedPotions: createEmptyPotions(),
    packedBoxes: createEmptyPackedBoxes(),
  });
  assert.equal(s1Partial.state, 1);
  assert.equal(s1Partial.contractLine, `Contrato #1: ${firstOrder.potionName}`);
  assert.equal(
    s1Partial.stepLine,
    `Caldeirão: ${firstOrder.potionName} (1/1x Flor-de-Orvalho, 0/1x Cogumelo Vidro)`
  );

  // Estado 2: Poção pronta no inventário, ainda não embalada
  const s2 = getDeliveryHudStatus({
    activeContractOrderId: firstOrder.id,
    deliveries,
    ingredients: createEmptyIngredients(),
    craftedPotions: { ...createEmptyPotions(), [firstOrder.potionId]: 1 },
    packedBoxes: createEmptyPackedBoxes(),
  });
  assert.equal(s2.state, 2);
  assert.equal(s2.contractLine, `Contrato #1: ${firstOrder.potionName}`);
  assert.equal(s2.stepLine, 'Coloque na caixa da bancada [E] → Casa Nº 1');

  // Estado 3: Caixa embalada pronta/carregada
  const s3 = getDeliveryHudStatus({
    activeContractOrderId: firstOrder.id,
    deliveries,
    ingredients: createEmptyIngredients(),
    craftedPotions: createEmptyPotions(),
    packedBoxes: { ...createEmptyPackedBoxes(), [firstOrder.townId]: 1 },
  });
  assert.equal(s3.state, 3);
  assert.equal(s3.contractLine, `Contrato #1: ${firstOrder.potionName}`);
  assert.equal(
    s3.stepLine,
    `Entregar em ${firstOrder.townName} · Casa Nº 1`
  );

  // Estado 4: Entrega concluída na cidade (até dormir e resetar para o Estado 0)
  const afterDelivery = deliveries.map((d) =>
    d.id === firstOrder.id ? { ...d, delivered: true } : d
  );
  const s4 = getDeliveryHudStatus({
    activeContractOrderId: null,
    deliveries: afterDelivery,
    ingredients: createEmptyIngredients(),
    craftedPotions: createEmptyPotions(),
    packedBoxes: createEmptyPackedBoxes(),
  });
  assert.equal(s4.state, 4);
  assert.equal(s4.stepLine, 'Volte para a cabana e descanse até amanhã.');

  // Dia seguinte após dormir: reseta para o Estado 0
  const nextDayOrders = createOrdersForDay(2, 2);
  const resetS0 = getDeliveryHudStatus({
    activeContractOrderId: null,
    deliveries: nextDayOrders,
    ingredients: createEmptyIngredients(),
    craftedPotions: createEmptyPotions(),
    packedBoxes: createEmptyPackedBoxes(),
  });
  assert.equal(resetS0.state, 0);
  assert.equal(resetS0.contractLine, '');
  assert.equal(resetS0.stepLine, '');
});

test('positional dragonfly wing-buzz and flight wind audio scale dynamically with distance, mount state, speed, and bank', () => {
  const nearIdle = computeDragonflyFlightAudioParams({
    active: true,
    mounted: false,
    speed3d: 0,
    verticalSpeed: 0,
    bankAngle: 0,
    boostActive: false,
    altitude: 0,
    dfX: 8,
    dfY: 2,
    dfZ: 8,
    listenerX: 6,
    listenerY: 2,
    listenerZ: 8,
  });
  assert.ok(nearIdle.wingGain > 0);
  assert.equal(nearIdle.flightWindGain, 0);

  const farIdle = computeDragonflyFlightAudioParams({
    active: true,
    mounted: false,
    speed3d: 0,
    verticalSpeed: 0,
    bankAngle: 0,
    boostActive: false,
    altitude: 0,
    dfX: 8,
    dfY: 2,
    dfZ: 8,
    listenerX: 50,
    listenerY: 2,
    listenerZ: 8,
  });
  assert.equal(farIdle.wingGain, 0);

  const slowHover = computeDragonflyFlightAudioParams({
    active: true,
    mounted: true,
    speed3d: 1,
    verticalSpeed: 0,
    bankAngle: 0,
    boostActive: false,
    altitude: 4,
    dfX: 0,
    dfY: 6,
    dfZ: -0.7,
    listenerX: 0,
    listenerY: 6.4,
    listenerZ: 0,
  });

  const fastBankFlight = computeDragonflyFlightAudioParams({
    active: true,
    mounted: true,
    speed3d: 22,
    verticalSpeed: 4,
    bankAngle: 0.14,
    boostActive: true,
    altitude: 18,
    dfX: 0,
    dfY: 20,
    dfZ: -0.7,
    listenerX: 0,
    listenerY: 20.4,
    listenerZ: 0,
  });

  assert.ok(fastBankFlight.wingGain > slowHover.wingGain);
  assert.ok(fastBankFlight.wingFlutterHz > slowHover.wingFlutterHz);
  assert.ok(fastBankFlight.flightWindGain > slowHover.flightWindGain);
  assert.ok(fastBankFlight.flightWindFreqHz > slowHover.flightWindFreqHz);
  assert.ok(fastBankFlight.flightWindPan < 0);

  const inactive = computeDragonflyFlightAudioParams({
    active: false,
    mounted: true,
    speed3d: 20,
    verticalSpeed: 0,
    bankAngle: 0,
    boostActive: false,
    altitude: 10,
    dfX: 0,
    dfY: 12,
    dfZ: 0,
    listenerX: 0,
    listenerY: 12.4,
    listenerZ: 0,
  });
  assert.equal(inactive.wingGain, 0);
  assert.equal(inactive.flightWindGain, 0);

  // Headless Node environment safety (no window/AudioContext)
  const audio = new GameAudio();
  audio.startAmbience();
  audio.updateListenerPose(0, 2, 0, 0, 0, -1, 0, 1, 0);
  audio.updateDragonflyFlightAudio({
    active: true,
    mounted: true,
    speed3d: 14,
    verticalSpeed: 1,
    bankAngle: -0.1,
    boostActive: false,
    altitude: 8,
    dfX: 0,
    dfY: 10,
    dfZ: -0.6,
  });
  audio.silenceDragonflyFlightAudio();
  audio.updateRainAudio(0.8, true, true);
  audio.playLightningStrike3D('near', 18, 22, -12, true);
  audio.playLightningStrike3D('distant', -70, 34, -55, true);
  audio.playThunder('distant', -0.4, true);
  audio.playThunder('near', 0.3, true);
  audio.playThunder3D('near', 18, 22, -12, true);
  audio.playThunder3D('distant', -70, 34, -55, true);
  audio.setMuted(true);
  audio.dispose();

  // 3D lightning & thunder spatial audio parameters
  const nearRight = computeThunder3DAudioParams({
    kind: 'near',
    strikeX: 20,
    strikeY: 28,
    strikeZ: -10,
    listenerX: 0,
    listenerY: 12,
    listenerZ: 0,
    listenerFwdX: 0,
    listenerFwdZ: -1,
    outdoors: true,
  });
  const distantLeft = computeThunder3DAudioParams({
    kind: 'distant',
    strikeX: -85,
    strikeY: 36,
    strikeZ: -20,
    listenerX: 0,
    listenerY: 12,
    listenerZ: 0,
    listenerFwdX: 0,
    listenerFwdZ: -1,
    outdoors: true,
  });
  const nearIndoors = computeThunder3DAudioParams({
    kind: 'near',
    strikeX: 20,
    strikeY: 28,
    strikeZ: -10,
    listenerX: 0,
    listenerY: 12,
    listenerZ: 0,
    listenerFwdX: 0,
    listenerFwdZ: -1,
    outdoors: false,
  });

  assert.ok(nearRight.stereoPan > 0.7);
  assert.ok(distantLeft.stereoPan < -0.7);
  assert.ok(nearRight.elevationRatio > 0);
  assert.ok(nearRight.rumblePeakGain > distantLeft.rumblePeakGain);
  assert.ok(nearRight.lowpassStartHz > distantLeft.lowpassStartHz);
  assert.ok(nearRight.crackGain > distantLeft.crackGain);
  assert.ok(nearRight.strikeSparkGain > distantLeft.strikeSparkGain);
  assert.ok(distantLeft.echoDelaySec > nearRight.echoDelaySec);
  assert.ok(nearIndoors.rumblePeakGain < nearRight.rumblePeakGain);
});

test('balanced day/night weather gives moderate night rain with dry gaps, rarer daytime rain, mostly normal rain over storms, and no same-period re-triggers', () => {
  let seed = 424242;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  assert.ok(DAY_RAIN_PROBABILITY < NIGHT_RAIN_PROBABILITY);
  assert.ok(NORMAL_RAIN_SHARE > 0.65);

  // 1. Direct rain type distribution: light_rain (normal rain) is much more frequent than heavy_rain
  let sampledLight = 0;
  let sampledHeavy = 0;
  for (let i = 0; i < 400; i++) {
    if (rollRainWeatherKind(rng) === 'light_rain') sampledLight += 1;
    else sampledHeavy += 1;
  }
  assert.ok(sampledLight > sampledHeavy * 2, `Expected light_rain (${sampledLight}) >> heavy_rain (${sampledHeavy})`);

  // 2. Simulate 45 full day/night cycles (150s day + 180s night per cycle)
  let state = createInitialWeatherState();
  let rainyDays = 0;
  let rainyNights = 0;
  let maxRainyNightStreak = 0;
  let curRainyNightStreak = 0;
  let normalRainEpisodes = 0;
  let heavyStormEpisodes = 0;
  let distantStrikes = 0;
  let nearStrikes = 0;
  let lightningDuringLightRain = 0;

  for (let cycle = 0; cycle < 45; cycle++) {
    let dayRained = false;
    let nightRained = false;
    let dayTransitionsToRain = 0;
    let nightTransitionsToRain = 0;

    for (let i = 0; i < 750; i++) {
      const res = stepWeatherDirector(state, { isNight: false, isMounted: false }, 0.2, rng);
      if (res.transitionedTo === 'light_rain' || res.transitionedTo === 'heavy_rain') {
        dayRained = true;
        dayTransitionsToRain += 1;
        if (res.transitionedTo === 'light_rain') normalRainEpisodes += 1;
        else heavyStormEpisodes += 1;
      }
      if (state.targetKind === 'light_rain') {
        lightningDuringLightRain += res.lightningEvents.length;
      }
      for (const ev of res.lightningEvents) {
        if (ev.kind === 'distant') distantStrikes += 1;
        else nearStrikes += 1;
      }
    }
    assert.ok(dayTransitionsToRain <= 1, 'Rain must not restart repeatedly within the same day');
    if (dayRained) rainyDays += 1;

    for (let i = 0; i < 900; i++) {
      // Mount/dismount periodically to verify mounting does not force rain or re-trigger in same night
      const mounted = i >= 60 && i <= 420;
      const res = stepWeatherDirector(state, { isNight: true, isMounted: mounted }, 0.2, rng);
      if (res.transitionedTo === 'light_rain' || res.transitionedTo === 'heavy_rain') {
        nightRained = true;
        nightTransitionsToRain += 1;
        if (res.transitionedTo === 'light_rain') normalRainEpisodes += 1;
        else heavyStormEpisodes += 1;
      }
      if (state.targetKind === 'light_rain') {
        lightningDuringLightRain += res.lightningEvents.length;
      }
      for (const ev of res.lightningEvents) {
        if (ev.kind === 'distant') {
          distantStrikes += 1;
          assert.ok(ev.distance >= 65 && ev.thunderDelay >= 0.9);
        } else {
          nearStrikes += 1;
          assert.ok(ev.distance <= 36 && ev.thunderDelay <= 0.3);
        }
      }
    }
    assert.ok(nightTransitionsToRain <= 1, 'Rain must not restart repeatedly within the same night');

    if (nightRained) {
      rainyNights += 1;
      curRainyNightStreak += 1;
      maxRainyNightStreak = Math.max(maxRainyNightStreak, curRainyNightStreak);
    } else {
      curRainyNightStreak = 0;
    }

    // Also validate dawn clears any lingering storm smoothly when transitioning to day
    if (cycle === 0) {
      state.targetKind = 'heavy_rain';
      state.rainIntensity = 0.9;
      for (let i = 0; i < 60; i++) {
        stepWeatherDirector(state, { isNight: false, isMounted: false }, 0.2, rng);
      }
      assert.equal(state.kind, 'clear');
      assert.equal(state.rainIntensity, 0);
    }

    // Carry streak history across day boundaries just like resetForNewDay
    state = resetWeatherForNewDay(state, rng);
  }

  assert.ok(rainyNights >= 8 && rainyNights <= 24, `Expected moderate rainy nights (8..24 of 45), got ${rainyNights}`);
  assert.ok(rainyDays >= 2 && rainyDays < rainyNights, `Expected occasional daytime rain (${rainyDays}) less frequent than night (${rainyNights})`);
  assert.ok(maxRainyNightStreak <= 2, `Expected dry nights between rains (streak <= 2), got ${maxRainyNightStreak}`);
  assert.ok(normalRainEpisodes > heavyStormEpisodes, `Expected normal rain (${normalRainEpisodes}) > heavy storms (${heavyStormEpisodes})`);
  assert.ok(heavyStormEpisodes > 0, 'Expected occasional heavy rainstorms with lightning');
  assert.equal(lightningDuringLightRain, 0, 'Normal light rain must not spawn lightning strikes');
  assert.ok(distantStrikes > 0 && nearStrikes > 0, 'Expected distant and near lightning during heavy storms');

  // Bed rest resets active day weather cleanly into evening roll
  const bedState = createInitialWeatherState();
  bedState.targetKind = 'light_rain';
  bedState.kind = 'light_rain';
  bedState.rainIntensity = 0.42;
  prepareWeatherForBedToNight(bedState, rng);
  assert.equal(bedState.kind, 'clear');
  assert.equal(bedState.rainIntensity, 0);
  assert.equal(bedState.lastPeriod, 'night');
  assert.equal(bedState.periodRolled, false);

  // Lightning envelope & jagged 3D bolt generation
  const flashPeak = computeLightningFlashEnvelope(0.04, 0.5, 1.0);
  const flashEnd = computeLightningFlashEnvelope(0.55, 0.5, 1.0);
  assert.ok(flashPeak > 0.7);
  assert.equal(flashEnd, 0);

  const boltBuf = new Float32Array(48 * 6);
  const vertCount = writeLightningBoltSegments(boltBuf, 48, 10, -20, 2, 48, 'near', rng);
  assert.ok(vertCount >= 18 && vertCount <= 96 && vertCount % 2 === 0);
});

test('bed sleep transitions Day->Night and Night->NextDay, daytime blocks new orders, active contracts persist across sleep, and abandon frees the slot', () => {
  // 1. Daytime phases vs Nighttime phases & bed transitions
  assert.equal(getTimePhase(9.0), 'Manhã');
  assert.equal(getTimePhase(14.0), 'Tarde');
  assert.equal(isNightPeriod(9.0), false);
  assert.equal(isNightPeriod(14.0), false);
  assert.equal(isNightPeriod(18.0), true);
  assert.equal(isNightPeriod(4.0), true);

  const dayBed = computeBedTransition(START_HOUR);
  assert.equal(dayBed.kind, 'to_night');
  assert.equal(dayBed.nextHourFloat, REST_TO_DUSK_HOUR);
  assert.equal(isNightPeriod(dayBed.nextHourFloat), true);

  const nightBed = computeBedTransition(22.0);
  assert.equal(nightBed.kind, 'to_next_day');
  assert.equal(nightBed.nextHourFloat, START_HOUR);
  assert.equal(isNightPeriod(nightBed.nextHourFloat), false);

  // 2. Daytime order selection is blocked
  const day1 = createOrdersForDay(1, 1);
  const blockedDayPick = selectOrderContract(
    day1[1].id,
    null,
    day1,
    createEmptyPackedBoxes(),
    null,
    false
  );
  assert.equal(blockedDayPick.ok, false);
  assert.equal(blockedDayPick.activeContractOrderId, null);

  // 3. Nighttime order selection succeeds
  const nightPick = selectOrderContract(
    day1[1].id,
    null,
    day1,
    createEmptyPackedBoxes(),
    null,
    true
  );
  assert.equal(nightPick.ok, true);
  assert.equal(nightPick.activeContractOrderId, day1[1].id);

  // 4. Sleeping before finishing keeps the active contract intact across the rollover to next day
  const packed = packPotionIntoBox(
    day1[1],
    { ...createEmptyPotions(), [day1[1].potionId]: 1 },
    createEmptyPackedBoxes(),
    nightPick.activeContractOrderId
  );
  assert.equal(packed.ok, true);

  const nextDayState = createOrdersPreservingActiveContract(
    2,
    1,
    day1,
    nightPick.activeContractOrderId
  );
  assert.equal(nextDayState.activeContractOrderId, day1[1].id);
  const preserved = nextDayState.deliveries.find((d) => d.id === day1[1].id);
  assert.ok(preserved);
  assert.equal(preserved.orderNumber, day1[1].orderNumber);
  assert.equal(preserved.recipient, day1[1].recipient);
  assert.equal(preserved.delivered, false);
  const distinctNums = new Set(nextDayState.deliveries.map((d) => d.orderNumber));
  assert.equal(distinctNums.size, 3);

  // 5. Daytime HUD warns that the active contract is waiting for dusk
  const dayHudWithContract = getDeliveryHudStatus({
    activeContractOrderId: nextDayState.activeContractOrderId,
    deliveries: nextDayState.deliveries,
    ingredients: createEmptyIngredients(),
    craftedPotions: packed.craftedPotions,
    packedBoxes: packed.packedBoxes,
    hourFloat: START_HOUR,
  });
  assert.equal(dayHudWithContract.state, 3);
  assert.match(dayHudWithContract.stepLine, /anoitecer/i);

  // 6. Abandoning the active contract cancels it, unpacks any sealed box back to potion, and allows choosing another at night
  const abandoned = abandonActiveOrder(
    nextDayState.activeContractOrderId,
    nextDayState.deliveries,
    packed.craftedPotions,
    packed.packedBoxes,
    null
  );
  assert.equal(abandoned.ok, true);
  assert.equal(abandoned.activeContractOrderId, null);
  assert.equal(abandoned.refundedPotion, true);
  assert.equal(abandoned.packedBoxes[day1[1].townId], 0);
  assert.equal(abandoned.craftedPotions[day1[1].potionId], 1);

  const dayHudEmpty = getDeliveryHudStatus({
    activeContractOrderId: abandoned.activeContractOrderId,
    deliveries: nextDayState.deliveries,
    ingredients: createEmptyIngredients(),
    craftedPotions: abandoned.craftedPotions,
    packedBoxes: abandoned.packedBoxes,
    hourFloat: START_HOUR,
  });
  assert.equal(dayHudEmpty.state, 0);
  assert.equal(dayHudEmpty.contractLine, '');
  assert.equal(dayHudEmpty.stepLine, '');

  const pickAnotherAtNight = selectOrderContract(
    nextDayState.deliveries[0].id,
    abandoned.activeContractOrderId,
    nextDayState.deliveries,
    abandoned.packedBoxes,
    abandoned.droppedBoxTownId,
    true
  );
  assert.equal(pickAnotherAtNight.ok, true);
  assert.equal(pickAnotherAtNight.activeContractOrderId, nextDayState.deliveries[0].id);
});

test('stamina drains over ~12s sprinting, enforces reduced walk pace until 20-25% recovery, regens in ~5s, and is free on dragonfly', () => {
  const colliders: ReturnType<typeof createStaticColliders> = [];
  const body: PlayerBodyState = {
    x: 0,
    y: 0,
    z: 20,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: 0,
    pitch: 0,
    grounded: true,
    coyoteTimer: 0.1,
    jumpBufferTimer: 0,
    walkDistance: 0,
    isMounted: false,
  };

  let stamina = 100;
  const dt = 0.05;

  // 1. After 6s of continuous sprinting, stamina should still be ~50% (not depleted early)
  for (let i = 0; i < 120; i++) {
    stamina = stepPlayerMovement(
      body,
      { forward: 1, strafe: 0, sprint: true, jumpJustPressed: false, jumpHeld: false, ascend: 0 },
      dt,
      colliders,
      stamina
    ).stamina;
  }
  assert.ok(stamina > 45 && stamina < 55, `Expected ~50% stamina at 6s, got ${stamina}`);

  // 2. Completing 12s total continuous sprinting drains stamina to 0 and triggers exhaustion
  for (let i = 0; i < 120; i++) {
    stamina = stepPlayerMovement(
      body,
      { forward: 1, strafe: 0, sprint: true, jumpJustPressed: false, jumpHeld: false, ascend: 0 },
      dt,
      colliders,
      stamina
    ).stamina;
  }
  assert.equal(stamina, 0);
  assert.equal(body.staminaExhausted, true);

  // 3. While exhausted (< 20-25%), holding sprint cannot drain stamina and speed drops below normal WALK_SPEED
  for (let i = 0; i < 10; i++) {
    stamina = stepPlayerMovement(
      body,
      { forward: 1, strafe: 0, sprint: true, jumpJustPressed: false, jumpHeld: false, ascend: 0 },
      dt,
      colliders,
      stamina
    ).stamina;
  }
  const exhaustedSpeed = Math.hypot(body.vx, body.vz);
  assert.ok(stamina > 0 && stamina < STAMINA_RECOVERY_THRESHOLD);
  assert.equal(body.staminaExhausted, true);
  assert.ok(
    exhaustedSpeed <= EXHAUSTED_WALK_SPEED + 0.15 && exhaustedSpeed < WALK_SPEED - 0.5,
    `Expected reduced exhausted walk speed (~${EXHAUSTED_WALK_SPEED}), got ${exhaustedSpeed}`
  );

  // 4. Total ~5s of natural recovery from 0% brings stamina back to 100% and clears exhaustion
  for (let i = 0; i < 90; i++) {
    stamina = stepPlayerMovement(
      body,
      { forward: 0, strafe: 0, sprint: false, jumpJustPressed: false, jumpHeld: false, ascend: 0 },
      dt,
      colliders,
      stamina
    ).stamina;
  }
  assert.equal(stamina, 100);
  assert.equal(body.staminaExhausted, false);

  // 5. Mounted dragonfly flight never consumes stamina even while holding sprint
  body.isMounted = true;
  body.y = 6;
  let flyStamina = 80;
  for (let i = 0; i < 20; i++) {
    flyStamina = stepPlayerMovement(
      body,
      { forward: 1, strafe: 0, sprint: true, jumpJustPressed: false, jumpHeld: false, ascend: 0 },
      dt,
      colliders,
      flyStamina
    ).stamina;
  }
  assert.ok(flyStamina >= 80, `Dragonfly flight should not drain stamina, got ${flyStamina}`);
});

test('healing potion drink animation runs 0.8-1.0s before deducting potion charge and restoring health', () => {
  assert.ok(HEAL_ANIM_DURATION >= 0.8 && HEAL_ANIM_DURATION <= 1.0);
  assert.equal(canStartHealPotion(0, 50, 100, 0).reason, 'empty');
  assert.equal(canStartHealPotion(2, 100, 100, 0).reason, 'full');
  assert.equal(canStartHealPotion(2, 50, 100, 0.4).reason, 'active');
  assert.equal(canStartHealPotion(2, 50, 100, 0).ok, true);

  // Mid-animation: charge and health remain pending until drink completes
  const mid = stepHealingPotionAnim(HEAL_ANIM_DURATION, 0.45, 2, 50, 100);
  assert.equal(mid.completed, false);
  assert.ok(mid.nextTimer > 0);
  assert.equal(mid.nextPotions, 2);
  assert.equal(mid.nextHealth, 50);

  // End of animation: bottle disappears, charge deducts 1, and health heals by +40 (clamped)
  const done = stepHealingPotionAnim(mid.nextTimer, 0.5, 2, 50, 100);
  assert.equal(done.completed, true);
  assert.equal(done.nextTimer, 0);
  assert.equal(done.nextPotions, 1);
  assert.equal(done.nextHealth, 50 + HEAL_POTION_AMOUNT);
});

test('diegetic 3D potion shelf supports per-slot placement, specific bottle pickup, and capacity checks', () => {
  let slots = createEmptyShelfSlots();
  assert.equal(slots.length, SHELF_SLOT_COUNT);
  assert.equal(findFirstEmptyShelfSlot(slots), 0);

  let crafted = {
    ...createEmptyPotions(),
    elixir_orvalho: 2,
    tonico_nevoa: 1,
  };

  // Placing an Elixir into slot 4 moves 1 from backpack to slot 4
  const placed1 = placePotionInShelfSlot(4, 'elixir_orvalho', crafted, slots);
  assert.equal(placed1.ok, true);
  crafted = placed1.craftedPotions;
  slots = placed1.shelfSlots;
  assert.equal(slots[4], 'elixir_orvalho');
  assert.equal(crafted.elixir_orvalho, 1);

  // Placing another potion onto occupied slot 4 is rejected
  const blockedOverlap = placePotionInShelfSlot(4, 'tonico_nevoa', crafted, slots);
  assert.equal(blockedOverlap.ok, false);
  assert.equal(slots[4], 'elixir_orvalho');
  assert.equal(crafted.tonico_nevoa, 1);

  // Placing Tônico de Névoa into slot 9 succeeds and updates aggregate shelf count
  const placed2 = placePotionInShelfSlot(9, 'tonico_nevoa', crafted, slots);
  assert.equal(placed2.ok, true);
  crafted = placed2.craftedPotions;
  slots = placed2.shelfSlots;
  assert.deepEqual(countShelfPotions(slots), {
    ...createEmptyPotions(),
    elixir_orvalho: 1,
    tonico_nevoa: 1,
  });

  // Taking specifically from slot 9 returns Tônico de Névoa and empties only slot 9
  const taken2 = takePotionFromShelfSlot(9, crafted, slots);
  assert.equal(taken2.ok, true);
  assert.equal(taken2.potionId, 'tonico_nevoa');
  crafted = taken2.craftedPotions;
  slots = taken2.shelfSlots;
  assert.equal(slots[9], null);
  assert.equal(slots[4], 'elixir_orvalho');
  assert.equal(crafted.tonico_nevoa, 1);

  // Taking from an empty slot fails cleanly
  const takenEmpty = takePotionFromShelfSlot(9, crafted, slots);
  assert.equal(takenEmpty.ok, false);
  assert.equal(takenEmpty.potionId, null);

  // Full shelf returns -1 for findFirstEmptyShelfSlot
  const fullSlots = Array.from({ length: SHELF_SLOT_COUNT }, () => 'essencia_cinzas' as const);
  assert.equal(findFirstEmptyShelfSlot(fullSlots), -1);
});

test('3D cauldron evaluateCauldronMix handles up to 3 ingredients, rare catalyst bonus, and spoiled state', () => {
  assert.equal(MAX_CAULDRON_INGREDIENTS, 3);
  assert.equal(evaluateCauldronMix([]).state, 'empty');

  const step1 = evaluateCauldronMix(['flor_orvalho']);
  assert.equal(step1.state, 'brewing');
  assert.equal(step1.craftResult, null);

  const ready2 = evaluateCauldronMix(['flor_orvalho', 'cogumelo_vidro']);
  assert.equal(ready2.state, 'ready');
  assert.equal(ready2.craftResult?.potionId, 'elixir_orvalho');
  assert.equal(ready2.bonusExtraBottle, false);

  const readyOil = evaluateCauldronMix(['oleo_luminoso', 'resina']);
  assert.equal(readyOil.state, 'ready');
  assert.equal(readyOil.craftResult?.kind, 'lantern_oil');

  const readyHeal = evaluateCauldronMix(['resina', 'folha_cinza']);
  assert.equal(readyHeal.state, 'ready');
  assert.equal(readyHeal.craftResult?.kind, 'field_tonic');
  assert.ok((readyHeal.craftResult?.healthPotionGain ?? 0) >= 1);

  // Adding a 3rd rare catalyst upgrades a valid 2-ingredient order recipe into a 2x bonus brew
  const bonus3 = evaluateCauldronMix(['flor_orvalho', 'cogumelo_vidro', 'esporo_dourado']);
  assert.equal(bonus3.state, 'ready');
  assert.equal(bonus3.craftResult?.potionId, 'elixir_orvalho');
  assert.equal(bonus3.bonusExtraBottle, true);

  // Adding a mismatched 3rd ingredient spoils the brew (must be emptied with [F])
  const spoiled3 = evaluateCauldronMix(['flor_orvalho', 'cogumelo_vidro', 'folha_cinza']);
  assert.equal(spoiled3.state, 'spoiled');
  assert.equal(spoiled3.craftResult, null);
});

test('Barril de Óleo cargo is sold across all 3 towns and blocks duplicate carrying until unloaded', () => {
  assert.equal(MAX_CABIN_OIL_CHARGES, 10);
  const upgrades = createInitialUpgrades();
  const consumables = createInitialConsumables();

  for (const shopId of ['lantern_atelier', 'flask_cork_shop', 'travel_apothecary'] as const) {
    const hasOffer = SHOP_CATALOG[shopId].offers.some((o) => o.id === 'oil_barrel_cargo');
    assert.equal(hasOffer, true, `${shopId} should sell Barril de Óleo`);

    const bought = purchaseShopOffer(shopId, 'oil_barrel_cargo', 100, upgrades, consumables, {
      carryingPurchasedOilBarrel: false,
    });
    assert.equal(bought.ok, true);
    assert.equal(bought.purchasedOilBarrel, true);
    assert.equal(bought.barkCoins, 100 - OIL_BARREL_CARGO_COST);

    const blockedDup = purchaseShopOffer(shopId, 'oil_barrel_cargo', 100, upgrades, consumables, {
      carryingPurchasedOilBarrel: true,
    });
    assert.equal(blockedDup.ok, false);
  }
});

test('backpack vertical placement uses exact downward raycast and highest footprint surface with safety clearance', () => {
  // Safety margin stays within +0.03..+0.05 units above groundY
  assert.ok(BACKPACK_GROUND_CLEARANCE >= 0.03 && BACKPACK_GROUND_CLEARANCE <= 0.05);

  // Sample offsets cover center + rotated perimeter corners/edges
  const offsets0 = getBackpackBaseSampleOffsets(0);
  assert.equal(offsets0.length, 9);
  assert.deepEqual(offsets0[0], { dx: 0, dz: 0 });
  assert.ok(Math.abs(offsets0[1].dx + BACKPACK_BASE_HALF_WIDTH) < 1e-6);
  assert.ok(Math.abs(offsets0[1].dz + BACKPACK_BASE_BACK_EXTENT) < 1e-6);
  assert.ok(Math.abs(offsets0[4].dx - BACKPACK_BASE_HALF_WIDTH) < 1e-6);
  assert.ok(Math.abs(offsets0[4].dz - BACKPACK_BASE_FRONT_EXTENT) < 1e-6);

  // At 90 deg rotation, local X maps to world -Z and local Z maps to world +X
  const offsets90 = getBackpackBaseSampleOffsets(Math.PI / 2);
  assert.ok(Math.abs(offsets90[4].dx - BACKPACK_BASE_FRONT_EXTENT) < 1e-5);
  assert.ok(Math.abs(offsets90[4].dz + BACKPACK_BASE_HALF_WIDTH) < 1e-5);

  // Picks highest valid ground sample across irregular/sloped terrain, falling back if empty
  assert.equal(resolveBackpackSurfaceY([0.1, 0.28, 0.14, -0.05], 0), 0.28);
  assert.equal(resolveBackpackSurfaceY([Number.NaN], 0.2), 0.2);
  assert.equal(resolveBackpackSurfaceY([], 0.15), 0.15);

  // Simulate cabin floor (top at y=0.20) + sloped forest ramp (rising +0.35m under one corner)
  const cabinFloor = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 0.08, 7.2),
    new THREE.MeshBasicMaterial()
  );
  cabinFloor.position.set(0, 0.16, 0);

  const slopedTerrainGeo = new THREE.PlaneGeometry(6, 6, 1, 1);
  slopedTerrainGeo.rotateX(-Math.PI / 2);
  const posAttr = slopedTerrainGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const lx = posAttr.getX(i);
    const lz = posAttr.getZ(i);
    posAttr.setY(i, 1.0 + lx * 0.35 + lz * 0.2);
  }
  const slopedMesh = new THREE.Mesh(slopedTerrainGeo, new THREE.MeshBasicMaterial());
  slopedMesh.position.set(20, 0, 20);

  cabinFloor.updateMatrixWorld(true);
  slopedMesh.updateMatrixWorld(true);

  const raycaster = new THREE.Raycaster();
  const down = new THREE.Vector3(0, -1, 0);

  const sampleSurface = (cx: number, cz: number, yaw: number, targets: THREE.Object3D[]) => {
    const ys: number[] = [];
    for (const off of getBackpackBaseSampleOffsets(yaw)) {
      raycaster.set(new THREE.Vector3(cx + off.dx, 6, cz + off.dz), down);
      const hits = raycaster.intersectObjects(targets, false);
      if (hits.length > 0) ys.push(hits[0].point.y);
    }
    return resolveBackpackSurfaceY(ys, 0);
  };

  // Inside cabin: player body.y is 0.0, but real floor top is 0.20 -> backpack base rests at 0.20 + clearance
  const cabinGroundY = sampleSurface(0.2, -1.1, Math.PI, [cabinFloor]);
  assert.ok(Math.abs(cabinGroundY - 0.2) < 1e-4);
  assert.ok(cabinGroundY + BACKPACK_GROUND_CLEARANCE > 0.2);

  // On sloped forest ground: highest corner under base determines level height so no edge clips
  const slopeCenterGroundY = 1.0;
  const slopeMaxGroundY = sampleSurface(20, 20, 0.4, [slopedMesh]);
  assert.ok(slopeMaxGroundY > slopeCenterGroundY + 0.08);
  assert.ok(slopeMaxGroundY + BACKPACK_GROUND_CLEARANCE > slopeMaxGroundY);

  cabinFloor.geometry.dispose();
  (cabinFloor.material as THREE.Material).dispose();
  slopedTerrainGeo.dispose();
  (slopedMesh.material as THREE.Material).dispose();
});

test('enlarged backpack grid spaces slots cleanly without hitbox overlap and steps back rows higher', () => {
  assert.equal(computeBackpackSlotLayout(0).length, 0);

  // Full 16-item inventory uses a crisp 4x4 tiered grid inside 0.76m x 0.52m cavity
  const full = computeBackpackSlotLayout(16);
  assert.equal(full.length, 16);
  assert.equal(full[0].rows, 4);

  // Adjacent slots in the same row have generous horizontal separation (>= 0.18m, wider than 0.145m hitbox)
  const colGap = full[1].x - full[0].x;
  assert.ok(colGap >= 0.18, `Expected horizontal slot gap >= 0.18m, got ${colGap}`);

  // Adjacent rows have clear depth separation (>= 0.125m, deeper than 0.115m hitbox)
  const rowGap = full[4].z - full[0].z;
  assert.ok(rowGap >= 0.125, `Expected depth row gap >= 0.125m, got ${rowGap}`);

  // Back rows step upward in Y relative to front rows so front items never occlude rear items
  assert.ok(full[0].y > full[4].y && full[4].y > full[8].y && full[8].y > full[12].y);
  assert.equal(full[12].y, 0);

  // Every slot stays comfortably inside the 0.76m x 0.52m interior floor
  for (const slot of full) {
    assert.ok(Math.abs(slot.x) <= 0.31);
    assert.ok(Math.abs(slot.z) <= 0.21);
  }
});

test('footstep surface detection distinguishes cabin wood, pier/canal bridges, paved roads, and forest grass', () => {
  // Cabin interior & front porch
  assert.equal(detectFootstepSurface(0.2, -0.3), 'wood');
  assert.equal(detectFootstepSurface(0, 4.4), 'wood');
  // Wooden pier & continuous cobblestone road where forest bridge used to be
  assert.equal(detectFootstepSurface(PIER_CENTER.x, PIER_CENTER.z), 'wood');
  const midX = (TOWN_ROUTES.mushroom_skylight[3].x + TOWN_ROUTES.mushroom_skylight[4].x) * 0.5;
  const midZ = (TOWN_ROUTES.mushroom_skylight[3].z + TOWN_ROUTES.mushroom_skylight[4].z) * 0.5;
  assert.equal(detectFootstepSurface(midX, midZ), 'stone');
  // Forest grass off-road
  assert.equal(detectFootstepSurface(-18, 22), 'grass');
  assert.equal(detectFootstepSurface(45, 72), 'grass');
  // Cobblestone path & town square
  assert.equal(detectFootstepSurface(0, 24), 'stone');
  assert.equal(detectFootstepSurface(TOWN_A.x, TOWN_A.z), 'stone');
});

test('procedural night ambience profile scales cricket bed, wind, and nocturnal event rate across day/night and indoors/outdoors', () => {
  const dayOutdoors = computeNightAmbienceProfile(0, true);
  assert.equal(dayOutdoors.cricketBedGain, 0);
  assert.equal(dayOutdoors.nightEventRate, 0);

  const nightOutdoors = computeNightAmbienceProfile(1, true);
  const nightIndoors = computeNightAmbienceProfile(1, false);
  assert.ok(nightOutdoors.cricketBedGain > 0.01);
  assert.ok(nightOutdoors.windGain > nightIndoors.windGain);
  assert.ok(nightOutdoors.cricketBedGain > nightIndoors.cricketBedGain);
  assert.ok(nightOutdoors.nightEventRate > nightIndoors.nightEventRate);

  // Headless Node safety: audio triggers must be safe no-ops without AudioContext
  const audio = new GameAudio();
  audio.playFootstep('wood', 1.0);
  audio.playFootstep('grass', 1.1);
  audio.playFootstep('stone', 1.2);
  audio.playNightCricketChirp();
  audio.playNightOwlHoot();
  audio.playNightLeafRustle();
  audio.playCabinWoodCreak();
  audio.updateAmbience(0.5, 0.9, true);
  audio.dispose();
});

test('crossroads signpost unscrambles near lit lantern (faster/further in strong mode) and re-scrambles when away or lantern off', () => {
  const realText = '<- CLARABOIA COGUM.';

  // Far away or lantern off -> scrambled
  const offClose = computeSignLanternRevealTarget(2.0, 'off', 1.5);
  assert.equal(offClose.targetReveal, 0);
  const strongFar = computeSignLanternRevealTarget(18.0, 'strong', 28);
  assert.equal(strongFar.targetReveal, 0);
  assert.notEqual(scrambleSignText(realText, 4, 0), realText);

  // Strong lantern vs low lantern: strong reaches further (7.5m) and reveals faster in range (5.0m)
  const strongFarReach = computeSignLanternRevealTarget(7.5, 'strong', 28);
  const lowFarReach = computeSignLanternRevealTarget(7.5, 'low', 12.5);
  assert.ok(strongFarReach.targetReveal > 0);
  assert.equal(lowFarReach.targetReveal, 0);

  const strongMid = computeSignLanternRevealTarget(5.0, 'strong', 28);
  const lowMid = computeSignLanternRevealTarget(5.0, 'low', 12.5);
  assert.ok(strongMid.targetReveal > lowMid.targetReveal);
  assert.ok(strongMid.revealSpeed > lowMid.revealSpeed);

  // Ember only gives faint glimpse up close
  const emberClose = computeSignLanternRevealTarget(1.2, 'ember', 4.8);
  assert.ok(emberClose.targetReveal > 0 && emberClose.targetReveal <= 0.35);

  // Gradual reveal under strong lantern close up -> exact readable text
  const strongClose = computeSignLanternRevealTarget(3.5, 'strong', 28);
  assert.equal(strongClose.targetReveal, 1);
  let reveal = 0;
  for (let i = 0; i < 6; i++) {
    reveal = stepSignRevealProgress(reveal, strongClose.targetReveal, 0.1, strongClose.revealSpeed);
  }
  assert.equal(reveal, 1);
  assert.equal(scrambleSignText(realText, 12, reveal), realText);

  // Turning lantern off ([F]) or walking away scrambles back down to 0
  for (let i = 0; i < 10; i++) {
    reveal = stepSignRevealProgress(reveal, offClose.targetReveal, 0.08, offClose.revealSpeed);
  }
  assert.equal(reveal, 0);
  assert.notEqual(scrambleSignText(realText, 12, reveal), realText);
});

test('central cabin light exclusively lights cabin interior at night while allowing daytime sunlight', () => {
  const nightAtmo = computeAtmosphere(23.0);
  const insideNight = computeCabinLightingProfile(
    true,
    nightAtmo.sunIntensity,
    nightAtmo.hemiIntensity,
    0
  );
  assert.ok(insideNight.cabinLampIntensity >= 2.2 && insideNight.cabinLampIntensity <= 3.0);
  assert.equal(insideNight.sunIntensity, 0);
  assert.equal(insideNight.hemiIntensity, 0);
  assert.equal(insideNight.allowExteriorWorldLights, false);

  const insideNightLampOff = computeCabinLightingProfile(
    true,
    nightAtmo.sunIntensity,
    nightAtmo.hemiIntensity,
    0,
    false
  );
  assert.equal(insideNightLampOff.cabinLampIntensity, 0);
  assert.equal(insideNightLampOff.allowExteriorWorldLights, false);

  const dayAtmo = computeAtmosphere(13.5);
  const insideDay = computeCabinLightingProfile(
    true,
    dayAtmo.sunIntensity,
    dayAtmo.hemiIntensity,
    0
  );
  assert.ok(insideDay.cabinLampIntensity >= 2.2 && insideDay.cabinLampIntensity <= 3.0);
  assert.ok(insideDay.sunIntensity > 0);
  assert.ok(insideDay.hemiIntensity > 0);
  assert.equal(insideDay.allowExteriorWorldLights, false);

  const outsideNight = computeCabinLightingProfile(
    false,
    nightAtmo.sunIntensity,
    nightAtmo.hemiIntensity,
    0
  );
  assert.equal(outsideNight.allowExteriorWorldLights, true);
});

test('celestial Sun and Moon positions track 24h cycle accurately across day and night', () => {
  const noon = computeCelestialSkyPositions(12.0, 122);
  assert.equal(noon.sunVisible, true);
  assert.equal(noon.moonVisible, false);
  assert.ok(noon.sunPos.y > 90);
  assert.ok(noon.sunlightFactor > 0.9);

  const midnight = computeCelestialSkyPositions(0.0, 122);
  assert.equal(midnight.sunVisible, false);
  assert.equal(midnight.moonVisible, true);
  assert.ok(midnight.moonPos.y > 90);
  assert.equal(midnight.sunlightFactor, 0);
});

test('cauldron recipe book starts with all ? and black item silhouettes and unlocks progressively', () => {
  assert.equal(CAULDRON_RECIPE_BOOK.length, 23);
  for (const entry of CAULDRON_RECIPE_BOOK) {
    assert.ok(RECIPE_RESULT_SPRITES[entry.id], `Missing sprite for recipe ${entry.id}`);
  }

  // Initial state: zero ingredients and zero recipes discovered
  const emptyEntries = getRecipePosterEntries(new Set<IngredientId>(), new Set<RecipeId>());
  assert.equal(emptyEntries.length, 23);
  for (const row of emptyEntries) {
    assert.equal(row.ingADiscovered, false);
    assert.equal(row.ingBDiscovered, false);
    assert.equal(row.recipeDiscovered, false);
    assert.equal(row.label, '???');
    assert.equal(row.name, '???');
  }

  // Collecting animal items reveals only those item icons while keeping uncollected items/recipes hidden
  const afterPickup = getRecipePosterEntries(
    new Set<IngredientId>(['oleo_luminoso', 'flor_orvalho']),
    new Set<RecipeId>()
  );
  const brasaRow = afterPickup.find((e) => e.id === 'oleo_brasa')!;
  assert.equal(brasaRow.ingADiscovered, true);
  assert.equal(brasaRow.ingBDiscovered, true);
  assert.equal(brasaRow.recipeDiscovered, false);
  assert.equal(brasaRow.label, '???');

  const solarRow = afterPickup.find((e) => e.id === 'oleo_solar')!;
  assert.equal(solarRow.ingADiscovered, true);
  assert.equal(solarRow.ingBDiscovered, false);
  assert.equal(solarRow.recipeDiscovered, false);

  // Crafting a recipe unlocks its result icon and name on the mural
  const afterCraft = getRecipePosterEntries(
    new Set<IngredientId>(['oleo_luminoso', 'flor_orvalho']),
    new Set<RecipeId>(['oleo_brasa'])
  );
  const brasaUnlocked = afterCraft.find((e) => e.id === 'oleo_brasa')!;
  assert.equal(brasaUnlocked.recipeDiscovered, true);
  assert.equal(brasaUnlocked.label, 'OLEO BRASA');
});

test('animal-dropped ingredients craft distinct lantern oil and field survival recipes', () => {
  const brasa = evaluateCauldronMix(['oleo_luminoso', 'flor_orvalho']);
  assert.equal(brasa.state, 'ready');
  assert.equal(brasa.craftResult?.recipeId, 'oleo_brasa');
  assert.equal(brasa.craftResult?.kind, 'lantern_oil');
  assert.ok((brasa.craftResult?.healthGain ?? 0) > 0);

  const cristal = evaluateCauldronMix(['oleo_luminoso', 'cogumelo_vidro']);
  assert.equal(cristal.state, 'ready');
  assert.equal(cristal.craftResult?.recipeId, 'oleo_cristalino');
  assert.equal(cristal.craftResult?.fairySweetGain, 1);

  const penas = evaluateCauldronMix(['oleo_luminoso', 'folha_cinza']);
  assert.equal(penas.state, 'ready');
  assert.equal(penas.craftResult?.recipeId, 'oleo_cinzas');
  assert.equal(penas.craftResult?.sprintTonicGain, 1);

  const cura = evaluateCauldronMix(['resina', 'flor_orvalho']);
  assert.equal(cura.state, 'ready');
  assert.equal(cura.craftResult?.recipeId, 'cura_campestre');
  assert.equal(cura.craftResult?.healthPotionGain, 1);
  assert.ok((cura.craftResult?.healthGain ?? 0) > 0);

  const suspiro = evaluateCauldronMix(['resina', 'cogumelo_vidro']);
  assert.equal(suspiro.state, 'ready');
  assert.equal(suspiro.craftResult?.recipeId, 'frasco_suspiro');
  assert.equal(suspiro.craftResult?.soundFlaskGain, 1);

  const veloz = evaluateCauldronMix(['resina', 'folha_cinza']);
  assert.equal(veloz.state, 'ready');
  assert.equal(veloz.craftResult?.recipeId, 'tonico_agilidade');
  assert.equal(veloz.craftResult?.sprintTonicGain, 1);
});

test('first-delivery tutorial guides steps 1-15 from study kit pickup until first delivery completion', () => {
  const deliveries = createOrdersForDay(1, 1);
  const firstOrder = deliveries[0]; // elixir_orvalho -> flor_orvalho + cogumelo_vidro
  const targetTown = TOWN_CENTER_BY_ID[firstOrder.townId];
  const baseState = {
    completedDeliveriesCount: 0,
    deliveries,
    activeContractOrderId: null as string | null,
    hourFloat: 13.5,
    hasBestiaryKit: true,
    hasRaincoat: false,
    wearingRaincoat: false,
    ingredients: createEmptyIngredients(),
    craftedPotions: createEmptyPotions(),
    shelfPotions: createEmptyPotions(),
    packedBoxes: createEmptyPackedBoxes(),
    cauldronIngredients: [] as IngredientId[],
    packingBenchPotionId: null as typeof firstOrder.potionId | null,
    equippedIngredientId: null as IngredientId | null,
    equippedPotionId: null as typeof firstOrder.potionId | null,
    holdingEmptyFlask: false,
    isCarryingBox: false,
    isMounted: false,
  };

  // Step 1: Afternoon before picking up Polaroid camera & Bestiary on study desk (no 2nd paragraph tip)
  const s1Study = getFirstDeliveryTutorialStep({
    ...baseState,
    hasBestiaryKit: false,
  })!;
  assert.equal(s1Study.stepNumber, 1);
  assert.equal(s1Study.totalSteps, 15);
  assert.equal(s1Study.id, 'collect_study_kit');
  assert.ok(s1Study.instruction.includes('Câmera') && s1Study.instruction.includes('Bestiário'));
  assert.equal(s1Study.tip, '');

  // Step 2: Afternoon after study kit, before collecting 2 herbs
  const s2Forage = getFirstDeliveryTutorialStep(baseState)!;
  assert.equal(s2Forage.stepNumber, 2);
  assert.equal(s2Forage.totalSteps, 15);
  assert.equal(s2Forage.id, 'forage_and_stealth');
  assert.ok(s2Forage.instruction.includes('[Ctrl]'));
  assert.equal(s2Forage.tip, '');

  // Step 3: After collecting 2 herbs, rest in bed until dusk
  const ingTwo = {
    ...createEmptyIngredients(),
    flor_orvalho: 1,
    cogumelo_vidro: 1,
  };
  const s3Wait = getFirstDeliveryTutorialStep({
    ...baseState,
    ingredients: ingTwo,
  })!;
  assert.equal(s3Wait.stepNumber, 3);
  assert.equal(s3Wait.totalSteps, 15);
  assert.equal(s3Wait.id, 'wait_night');
  assert.ok(s3Wait.tip.includes('Configurações'));

  // Step 4: Nightfall without contract
  const s4Order = getFirstDeliveryTutorialStep({ ...baseState, hourFloat: 19.2 })!;
  assert.equal(s4Order.stepNumber, 4);
  assert.equal(s4Order.totalSteps, 15);
  assert.equal(s4Order.id, 'pick_order');

  // Step 5: Contract chosen, missing ingredients
  const s5Gather = getFirstDeliveryTutorialStep({
    ...baseState,
    hourFloat: 19.2,
    activeContractOrderId: firstOrder.id,
  })!;
  assert.equal(s5Gather.stepNumber, 5);
  assert.equal(s5Gather.totalSteps, 15);
  assert.equal(s5Gather.id, 'gather_ingredients');

  // Step 6: Both ingredients gathered, brew in cauldron
  const s6Brew = getFirstDeliveryTutorialStep({
    ...baseState,
    hourFloat: 19.2,
    activeContractOrderId: firstOrder.id,
    ingredients: ingTwo,
  })!;
  assert.equal(s6Brew.stepNumber, 6);
  assert.equal(s6Brew.totalSteps, 15);
  assert.equal(s6Brew.id, 'brew_ingredients');

  // Step 7: Cauldron ready -> bottle with empty flask
  const s7Bottle = getFirstDeliveryTutorialStep({
    ...baseState,
    hourFloat: 19.2,
    activeContractOrderId: firstOrder.id,
    cauldronIngredients: ['flor_orvalho', 'cogumelo_vidro'],
  })!;
  assert.equal(s7Bottle.stepNumber, 7);
  assert.equal(s7Bottle.totalSteps, 15);
  assert.equal(s7Bottle.id, 'bottle_potion');
  assert.equal(s7Bottle.tip, '');

  // Step 8: Potion bottled -> set on packing bench
  const s8Pack = getFirstDeliveryTutorialStep({
    ...baseState,
    hourFloat: 19.2,
    activeContractOrderId: firstOrder.id,
    craftedPotions: { ...createEmptyPotions(), elixir_orvalho: 1 },
    equippedPotionId: 'elixir_orvalho',
  })!;
  assert.equal(s8Pack.stepNumber, 8);
  assert.equal(s8Pack.totalSteps, 15);
  assert.equal(s8Pack.id, 'pack_potion');

  // Step 9: Potion on bench -> seal parcel
  const s9Seal = getFirstDeliveryTutorialStep({
    ...baseState,
    hourFloat: 19.2,
    activeContractOrderId: firstOrder.id,
    packingBenchPotionId: 'elixir_orvalho',
  })!;
  assert.equal(s9Seal.stepNumber, 9);
  assert.equal(s9Seal.totalSteps, 15);
  assert.equal(s9Seal.id, 'seal_parcel');

  // Step 10: Box sealed -> grab raincoat from rack, open backpack, and put it on
  const s10RaincoatRack = getFirstDeliveryTutorialStep({
    ...baseState,
    hourFloat: 19.2,
    activeContractOrderId: firstOrder.id,
    packedBoxes: { ...createEmptyPackedBoxes(), [firstOrder.townId]: 1 },
    isCarryingBox: true,
    hasRaincoat: false,
    wearingRaincoat: false,
    isMounted: false,
  })!;
  assert.equal(s10RaincoatRack.stepNumber, 10);
  assert.equal(s10RaincoatRack.totalSteps, 15);
  assert.equal(s10RaincoatRack.id, 'equip_raincoat');
  assert.ok(
    s10RaincoatRack.instruction.includes('cabideiro') &&
      s10RaincoatRack.instruction.includes('Mochila')
  );

  const s10RaincoatBag = getFirstDeliveryTutorialStep({
    ...baseState,
    hourFloat: 19.2,
    activeContractOrderId: firstOrder.id,
    packedBoxes: { ...createEmptyPackedBoxes(), [firstOrder.townId]: 1 },
    isCarryingBox: true,
    hasRaincoat: true,
    wearingRaincoat: false,
    isMounted: false,
  })!;
  assert.equal(s10RaincoatBag.stepNumber, 10);
  assert.equal(s10RaincoatBag.id, 'equip_raincoat');
  assert.ok(s10RaincoatBag.instruction.includes('Mochila'));

  // Step 11: Raincoat worn -> mount dragonfly (no flight/backpack tip clutter)
  const s11Mount = getFirstDeliveryTutorialStep({
    ...baseState,
    hourFloat: 19.2,
    activeContractOrderId: firstOrder.id,
    packedBoxes: { ...createEmptyPackedBoxes(), [firstOrder.townId]: 1 },
    isCarryingBox: true,
    hasRaincoat: true,
    wearingRaincoat: true,
    isMounted: false,
  })!;
  assert.equal(s11Mount.stepNumber, 11);
  assert.equal(s11Mount.totalSteps, 15);
  assert.equal(s11Mount.id, 'mount_dragonfly');
  assert.equal(s11Mount.tip, '');

  // Step 12: Mounted with box away from town -> fly to destination town
  const s12Fly = getFirstDeliveryTutorialStep({
    ...baseState,
    hourFloat: 19.2,
    activeContractOrderId: firstOrder.id,
    packedBoxes: { ...createEmptyPackedBoxes(), [firstOrder.townId]: 1 },
    isCarryingBox: true,
    hasRaincoat: true,
    wearingRaincoat: true,
    isMounted: true,
    playerX: 0,
    playerZ: 0,
  })!;
  assert.equal(s12Fly.stepNumber, 12);
  assert.equal(s12Fly.totalSteps, 15);
  assert.equal(s12Fly.id, 'fly_to_town');

  // Step 13: Near destination town -> land and deliver at door
  const s13Deliver = getFirstDeliveryTutorialStep({
    ...baseState,
    hourFloat: 19.2,
    activeContractOrderId: firstOrder.id,
    packedBoxes: { ...createEmptyPackedBoxes(), [firstOrder.townId]: 1 },
    isCarryingBox: true,
    hasRaincoat: true,
    wearingRaincoat: true,
    isMounted: true,
    playerX: targetTown.x,
    playerZ: targetTown.z,
  })!;
  assert.equal(s13Deliver.stepNumber, 13);
  assert.equal(s13Deliver.totalSteps, 15);
  assert.equal(s13Deliver.id, 'deliver_order');

  // Step 14: Completed first delivery -> return safely to cabin
  const s14Return = getFirstDeliveryTutorialStep({
    ...baseState,
    completedDeliveriesCount: 1,
    hourFloat: 20.0,
    playerX: -98,
    playerZ: 24,
  })!;
  assert.equal(s14Return.stepNumber, 14);
  assert.equal(s14Return.totalSteps, 15);
  assert.equal(s14Return.id, 'return_cabin');
  assert.equal(s14Return.instruction, 'Volte em segurança para a cabana.');

  // Step 15: Back inside cabin -> sleep in bed to finish the day
  const s15Sleep = getFirstDeliveryTutorialStep({
    ...baseState,
    completedDeliveriesCount: 1,
    hourFloat: 20.4,
    playerX: 0,
    playerZ: 0,
    isMounted: false,
  })!;
  assert.equal(s15Sleep.stepNumber, 15);
  assert.equal(s15Sleep.totalSteps, 15);
  assert.equal(s15Sleep.id, 'sleep_finish_day');
  assert.equal(s15Sleep.instruction, 'Durma na Cama para encerrar o dia.');
  assert.equal(TUTORIAL_COMPLETION_COIN_REWARD, 20);

  // After sleeping and completing tutorial -> tutorial disappears
  const done = getFirstDeliveryTutorialStep({
    ...baseState,
    completedDeliveriesCount: 1,
    tutorialCompleted: true,
    hourFloat: 13.5,
  });
  assert.equal(done, null);
});

test('every map habitat zone spawns >= 4 animals strictly locked to its icon species, while forest ambient spawns stay outside icon zones in lower density', () => {
  let seed = 313;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const obstacles = [
    { x: 18, z: 22, radius: 1.0 },
    { x: -98, z: 24, radius: 1.1 },
    { x: -242, z: 138, radius: 1.2 },
    { x: -268, z: 306, radius: 1.1 },
    { x: 185, z: 54, radius: 1.0 },
    { x: 294, z: 306, radius: 1.1 },
    { x: 68, z: 168, radius: 1.2 },
    { x: 60, z: 175, radius: 1.0 },
    { x: 76, z: 174, radius: 1.05 },
    { x: 72, z: 158, radius: 1.1 },
    { x: -62, z: 288, radius: 1.1 },
    { x: -54, z: 294, radius: 1.0 },
    { x: -70, z: 284, radius: 1.15 },
    { x: -58, z: 279, radius: 1.05 },
  ];
  const placements = generateForestFaunaPlacements(obstacles, rng);

  // 1. Marked icon zones: >= 4 specimens, 100% locked to zone.species, never mixed with other species
  for (const zone of FAUNA_HABITAT_ZONES) {
    const zoneAnimals = placements.filter((p) => p.zoneId === zone.id);
    assert.ok(
      zoneAnimals.length >= 4,
      `Zone ${zone.id} (${zone.habitatName}) must spawn >= 4 animals, got ${zoneAnimals.length}`
    );

    const speciesSet = new Set(zoneAnimals.map((p) => p.species));
    assert.equal(
      speciesSet.size,
      1,
      `Zone ${zone.id} must spawn ONLY 1 species (${zone.species}), found ${Array.from(speciesSet).join(', ')}`
    );
    assert.equal(zoneAnimals[0].species, zone.species);

    const raritySet = new Set(zoneAnimals.map((p) => p.rarity));
    assert.ok(
      raritySet.size >= 2,
      `Zone ${zone.id} should include mild color/rarity variety within the same species`
    );

    // Ensure NO foreign species from outside intruded inside this zone's radius
    const intruders = placements.filter(
      (p) =>
        p.species !== zone.species &&
        Math.hypot(p.x - zone.wx, p.z - zone.wz) < zone.radius + 12
    );
    assert.equal(
      intruders.length,
      0,
      `Zone ${zone.id} had foreign species intruding: ${intruders.map((i) => i.species).join(', ')}`
    );

    for (const p of zoneAnimals) {
      const distToIcon = Math.hypot(p.x - zone.wx, p.z - zone.wz);
      assert.ok(
        distToIcon <= zone.radius + 20,
        `Zone animal ${p.id} spawned too far from map marker (${distToIcon.toFixed(1)}m)`
      );
      for (const ob of obstacles) {
        assert.ok(Math.hypot(p.x - ob.x, p.z - ob.z) >= ob.radius + 1.8);
      }
      if (p.species === 'owl' || p.species === 'squirrel') {
        assert.ok(p.anchorTree, `Expected ${p.id} near trees to carry anchorTree`);
      }
    }
  }

  // 2. Outside icon zones: all 8 species appear in lower per-species count than marked zones
  const ambientAnimals = placements.filter((p) => !p.zoneId);
  const ambientSpecies = new Set(ambientAnimals.map((p) => p.species));
  assert.equal(ambientSpecies.size, 8, 'All 8 species should roam outside marked zones');
  for (const sp of ambientSpecies) {
    const ambCount = ambientAnimals.filter((p) => p.species === sp).length;
    const zoneCount = placements.filter((p) => p.zoneId && p.species === sp).length;
    assert.ok(
      ambCount < zoneCount,
      `Ambient forest count for ${sp} (${ambCount}) must be smaller than marked zone count (${zoneCount})`
    );
  }
});

test('squirrels cycle smoothly between ground foraging, climbing tree trunks, perching, and descending back down', () => {
  const flatGround = () => 1.0;
  const tree = { x: 10, z: 10, trunkRadius: 0.45, climbHeight: 3.0 };

  // Ground foraging (u ~ 0.14 -> phase = 2.0s)
  const groundPose = computeSquirrelClimbPose(13, 10, 2.2, 2.0, tree, flatGround);
  assert.equal(groundPose.climbing, false);
  assert.equal(groundPose.perched, false);
  assert.equal(groundPose.y, 1.0);

  // Mid-climb up trunk (u = 0.50 -> phase = 7.0s)
  const climbUpPose = computeSquirrelClimbPose(13, 10, 2.2, 7.0, tree, flatGround);
  assert.equal(climbUpPose.climbing, true);
  assert.ok(climbUpPose.y > 1.5 && climbUpPose.y < 4.0);
  assert.ok(climbUpPose.bodyPitch < -0.8);
  assert.ok(Math.hypot(climbUpPose.x - tree.x, climbUpPose.z - tree.z) >= tree.trunkRadius + 0.1);

  // Perched on upper trunk/canopy (u = 0.65 -> phase = 9.1s)
  const perchedPose = computeSquirrelClimbPose(13, 10, 2.2, 9.1, tree, flatGround);
  assert.equal(perchedPose.perched, true);
  assert.equal(perchedPose.y, 4.0);

  // Descending trunk (u = 0.82 -> phase = 11.48s)
  const climbDownPose = computeSquirrelClimbPose(13, 10, 2.2, 11.48, tree, flatGround);
  assert.equal(climbDownPose.climbing, true);
  assert.ok(climbDownPose.bodyPitch > 0.8);
  assert.ok(climbDownPose.y > 1.0 && climbDownPose.y < 4.0);
});

test('captured zone animals despawn cleanly and respawn either via timer or when player leaves and returns to the area', () => {
  const zone = FAUNA_HABITAT_ZONES[1];
  const critters = [0, 1, 2, 3, 4].map((i) => ({
    id: `c-${i}`,
    zoneId: zone.id,
    homeX: zone.wx + i * 3,
    homeZ: zone.wz,
    cooldown: 0,
    captured: false,
    group: { visible: true },
  }));

  // Capture all 5 while inside the zone
  for (const c of critters) {
    c.captured = true;
    c.cooldown = 32;
    c.group.visible = false;
  }

  // Stepping inside zone caps all-cleared cooldown <= 14s and keeps captured critters hidden
  stepFaunaRespawns(critters, zone.wx, zone.wz, 1);
  assert.ok(critters.every((c) => c.captured && !c.group.visible && c.cooldown <= 13.5));

  // Stepping outside the zone (> radius + 42m) triggers immediate area respawn for return visits
  stepFaunaRespawns(critters, zone.wx + zone.radius + 55, zone.wz, 0.1);
  assert.ok(critters.every((c) => !c.captured && c.group.visible && c.cooldown === 0));

  // Single capture inside zone also respawns naturally when cooldown expires
  critters[0].captured = true;
  critters[0].cooldown = 5;
  critters[0].group.visible = false;
  stepFaunaRespawns(critters, zone.wx, zone.wz, 6);
  assert.equal(critters[0].captured, false);
  assert.equal(critters[0].group.visible, true);
});

test('difficulty presets scale day/night cycle speed and night monster aggressiveness monotonically', () => {
  assert.deepEqual(DIFFICULTY_ORDER, ['easy', 'normal', 'hard']);
  assert.equal(isValidDifficultyId('easy'), true);
  assert.equal(isValidDifficultyId('normal'), true);
  assert.equal(isValidDifficultyId('hard'), true);
  assert.equal(isValidDifficultyId('invalid'), false);

  const easy = DIFFICULTY_PROFILES.easy;
  const normal = DIFFICULTY_PROFILES.normal;
  const hard = DIFFICULTY_PROFILES.hard;

  // Day/night cycle speed increases from easy -> normal -> hard
  const easyStep = advanceGameHour(14.0, 100, GAME_HOURS_PER_SECOND * easy.cycleSpeedMult);
  const normalStep = advanceGameHour(14.0, 100, GAME_HOURS_PER_SECOND * normal.cycleSpeedMult);
  const hardStep = advanceGameHour(14.0, 100, GAME_HOURS_PER_SECOND * hard.cycleSpeedMult);
  assert.ok(easyStep.hourFloat < normalStep.hourFloat && normalStep.hourFloat < hardStep.hourFloat);

  // Monster speed increases & reaction time tightens from easy -> normal -> hard
  const easySpeed = getMonsterSpeedMultiplier(0.6, 4, easy.monsterSpeedMult);
  const normalSpeed = getMonsterSpeedMultiplier(0.6, 4, normal.monsterSpeedMult);
  const hardSpeed = getMonsterSpeedMultiplier(0.6, 4, hard.monsterSpeedMult);
  assert.ok(easySpeed < normalSpeed && normalSpeed < hardSpeed);

  const easyReact = getReactionTimeMultiplier(4, easy.monsterReactionMult);
  const normalReact = getReactionTimeMultiplier(4, normal.monsterReactionMult);
  const hardReact = getReactionTimeMultiplier(4, hard.monsterReactionMult);
  assert.ok(easyReact > normalReact && normalReact > hardReact);

  // Pull damage scales cleanly with difficulty damageMult
  const makePuller = () => {
    const m = createMonsterSimState('sp-diff', 'shadow_puller', 0, 1);
    m.state = 'pulling';
    m.pullDirX = 1;
    m.pullDirZ = 0;
    return m;
  };
  const easyPullEv = stepMonsterAI(
    makePuller(),
    { x: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 0, lookDelta: 0, lanternState: 'low', isMounted: false, inCabin: false, speedMult: easySpeed, damageMult: easy.monsterDamageMult },
    0.5
  );
  const hardPullEv = stepMonsterAI(
    makePuller(),
    { x: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 0, lookDelta: 0, lanternState: 'low', isMounted: false, inCabin: false, speedMult: hardSpeed, damageMult: hard.monsterDamageMult },
    0.5
  );
  assert.ok((easyPullEv.pullDamage ?? 0) < (hardPullEv.pullDamage ?? 0));

  // Encounter density shifts higher on hard than easy for Entrega 3+
  let seed = 4242;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  let easyTotal = 0;
  let hardTotal = 0;
  for (let i = 0; i < 120; i++) {
    easyTotal += rollSingleTripEncounterCount(4, rng, easy.monsterEncounterAggro);
    hardTotal += rollSingleTripEncounterCount(4, rng, hard.monsterEncounterAggro);
  }
  assert.ok(easyTotal < hardTotal, `Expected hard (${hardTotal}) > easy (${easyTotal}) encounters`);
});

test('retro 8-bit chiptune sequences cover dragonfly flight bursts, item collection, and potion consumption safely', () => {
  for (const variant of ['herb', 'critter', 'tool', 'parcel'] as const) {
    const seq = getRetroItemCollectSequence(variant);
    assert.ok(seq.length >= 2);
    assert.ok(seq.some((n) => n.wave === 'square'));
    assert.ok(seq.every((n) => n.freq >= 100 && n.duration > 0 && n.volume > 0));
  }

  for (const potion of ['heal', 'sprint', 'oil', 'sound', 'sweet'] as const) {
    const seq = getRetroPotionConsumeSequence(potion);
    assert.ok(seq.length >= 3);
    assert.ok(seq.some((n) => n.wave === 'square'));
    assert.ok(seq.every((n) => n.freq >= 100 && n.duration > 0 && n.volume > 0));
  }

  const takeoff = getRetroDragonflyBurstSequence('takeoff');
  const land = getRetroDragonflyBurstSequence('land');
  assert.ok(takeoff[takeoff.length - 1].freq > takeoff[0].freq);
  assert.ok(land[land.length - 1].freq < land[0].freq);

  const hoverBeat = computeDragonflyWingBeatParams(0, 0, false, 0);
  const fastBeat = computeDragonflyWingBeatParams(18, 3, true, 1);
  assert.ok(hoverBeat.volume > 0 && hoverBeat.volume <= 0.04);
  assert.ok(fastBeat.volume >= hoverBeat.volume && fastBeat.volume <= 0.05);
  assert.ok(fastBeat.intervalSec < hoverBeat.intervalSec);
  assert.ok(fastBeat.filterHz <= 550);
  assert.ok(fastBeat.durationSec >= 0.02 && fastBeat.durationSec <= 0.05);

  assert.ok(INTERACT_SFX_VOLUMES.primary > 0 && INTERACT_SFX_VOLUMES.primary <= 0.06);
  assert.ok(INTERACT_SFX_VOLUMES.secondary > 0 && INTERACT_SFX_VOLUMES.secondary <= 0.05);
  for (const variant of ['herb', 'critter', 'tool', 'parcel'] as const) {
    assert.ok(getRetroItemCollectSequence(variant).every((n) => n.volume <= 0.07));
  }

  const audio = new GameAudio();
  audio.playInteract();
  audio.playItemCollect('herb');
  audio.playItemCollect('critter');
  audio.playItemCollect('tool');
  audio.playItemCollect('parcel');
  audio.playPotionConsume('heal');
  audio.playPotionConsume('sprint');
  audio.playPotionConsume('oil');
  audio.playPotionConsume('sound');
  audio.playPotionConsume('sweet');
  audio.playHealPotionDrink();
  audio.playDragonflyTakeoff();
  audio.playDragonflyLand();
  audio.dispose();
});

import {
  adaptControlPromptText,
  BOTTOM_HUD_HINTS_STORAGE_KEY,
  canDirectTapCabinProp,
  canLeftClickStorePolaroidFilmOnShelf,
  canTriggerWithLeftClick,
  detectInitialControlMode,
  hasAnyHandOrUiToUnequip,
  hasStoredBottomHudHints,
  loadStoredBottomHudHints,
  nextInputModePreference,
  resolveActiveControlMode,
  saveStoredBottomHudHints,
} from './inputMode';

test('adaptive input system auto-detects environment, honors manual overrides, and adapts key prompts cleanly', () => {
  // Phone / tablet with coarse pointer + touch -> touch
  assert.equal(
    detectInitialControlMode({
      hasCoarsePointer: true,
      maxTouchPoints: 5,
      viewportWidth: 390,
      viewportHeight: 844,
    }),
    'touch'
  );
  assert.equal(
    detectInitialControlMode({
      hasCoarsePointer: true,
      maxTouchPoints: 5,
      viewportWidth: 1024,
      viewportHeight: 768,
    }),
    'touch'
  );

  // Desktop / wide laptop even with touchscreen -> pc by default
  assert.equal(
    detectInitialControlMode({
      hasCoarsePointer: false,
      maxTouchPoints: 10,
      viewportWidth: 1440,
      viewportHeight: 900,
    }),
    'pc'
  );
  assert.equal(
    detectInitialControlMode({
      hasCoarsePointer: false,
      maxTouchPoints: 0,
      viewportWidth: 1280,
      viewportHeight: 720,
    }),
    'pc'
  );

  // Resolution & manual preference cycle
  assert.equal(resolveActiveControlMode('auto', 'touch'), 'touch');
  assert.equal(resolveActiveControlMode('auto', 'pc'), 'pc');
  assert.equal(resolveActiveControlMode('pc', 'touch'), 'pc');
  assert.equal(resolveActiveControlMode('touch', 'pc'), 'touch');
  assert.equal(nextInputModePreference('auto'), 'pc');
  assert.equal(nextInputModePreference('pc'), 'touch');
  assert.equal(nextInputModePreference('touch'), 'auto');

  // Prompt adaptation preserves PC text and rewrites key hints cleanly in Touch mode
  assert.equal(
    adaptControlPromptText('[E] Colher Erva Lunária', 'pc'),
    '[E] Colher Erva Lunária'
  );
  assert.equal(
    adaptControlPromptText('[E] Colher Erva Lunária', 'touch'),
    'Interagir: Colher Erva Lunária'
  );
  assert.equal(
    adaptControlPromptText('[Aperte E repetidamente para se soltar]', 'touch'),
    '[Toque em SOLTAR! repetidamente]'
  );
  assert.equal(
    adaptControlPromptText('(ou Espaço)', 'touch'),
    '(ou Espaço)'
  );
  assert.equal(
    adaptControlPromptText('Aperte [4] para segurar a caixa e entregue na vila.', 'touch'),
    'Toque em Caixa para segurar a caixa e entregue na vila.'
  );
  assert.equal(
    adaptControlPromptText('Aperte [5] para usar o regador e agache usando [Ctrl].', 'touch', 'pt-BR'),
    'Toque em Regador para usar o regador e agache pelo botão Agachar.'
  );
  assert.equal(
    adaptControlPromptText('Approach crouched using [Ctrl].', 'touch', 'en'),
    'Approach crouched with the Crouch button.'
  );
});

test('yellow raincoat neutralizes rain slowdown, soaked effect, and accelerated lantern drain outdoors', () => {
  // Clear outdoors -> no penalties
  const clearOut = computeRainExposureModifiers(0, false, false);
  assert.equal(clearOut.isExposed, false);
  assert.equal(clearOut.walkSpeedMult, 1);
  assert.equal(clearOut.lanternDrainMult, 1);
  assert.equal(clearOut.soakedIntensity, 0);

  // Heavy rain inside cabin -> sheltered even without raincoat
  const insideRain = computeRainExposureModifiers(1.0, true, false);
  assert.equal(insideRain.isExposed, false);
  assert.equal(insideRain.walkSpeedMult, 1);
  assert.equal(insideRain.lanternDrainMult, 1);
  assert.equal(insideRain.soakedIntensity, 0);

  // Heavy rain outdoors WITHOUT raincoat -> slower walk, soaked overlay, faster lantern drain
  const exposedRain = computeRainExposureModifiers(1.0, false, false);
  assert.equal(exposedRain.isExposed, true);
  assert.ok(exposedRain.walkSpeedMult < 0.85);
  assert.ok(exposedRain.lanternDrainMult > 1.35);
  assert.ok(exposedRain.soakedIntensity > 0.8);

  // Heavy rain outdoors WITH yellow raincoat -> neutralized
  const protectedRain = computeRainExposureModifiers(1.0, false, true);
  assert.equal(protectedRain.isExposed, false);
  assert.equal(protectedRain.walkSpeedMult, 1);
  assert.equal(protectedRain.lanternDrainMult, 1);
  assert.equal(protectedRain.soakedIntensity, 0);

  // Physics slowdown check vs protected speed
  const colliders = createStaticColliders();
  const bodyExposed: PlayerBodyState = {
    x: 0,
    y: floorHeightAt(0, 20),
    z: 20,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: Math.PI,
    pitch: 0,
    grounded: true,
    coyoteTimer: 0.1,
    jumpBufferTimer: 0,
    walkDistance: 0,
    isMounted: false,
  };
  const bodyProtected: PlayerBodyState = { ...bodyExposed };

  for (let i = 0; i < 60; i++) {
    stepPlayerMovement(
      bodyExposed,
      {
        forward: 1,
        strafe: 0,
        sprint: false,
        jumpJustPressed: false,
        jumpHeld: false,
        ascend: 0,
        walkSpeedMult: exposedRain.walkSpeedMult,
      },
      1 / 60,
      colliders,
      100
    );
    stepPlayerMovement(
      bodyProtected,
      {
        forward: 1,
        strafe: 0,
        sprint: false,
        jumpJustPressed: false,
        jumpHeld: false,
        ascend: 0,
        walkSpeedMult: protectedRain.walkSpeedMult,
      },
      1 / 60,
      colliders,
      100
    );
  }
  assert.ok(
    bodyProtected.z > bodyExposed.z + 0.5,
    `Expected raincoat wearer to cover more ground in rain (${bodyProtected.z} > ${bodyExposed.z})`
  );

  // Lantern drain comparison
  const lanternExposed = getLanternLightProfile('strong', 80, 1.0, false, exposedRain.lanternDrainMult);
  const lanternProtected = getLanternLightProfile('strong', 80, 1.0, false, protectedRain.lanternDrainMult);
  assert.ok(lanternExposed.oilDrainPerSec > lanternProtected.oilDrainPerSec);
});

test('rain cold exposure builds fast unprotected, slows drastically with yellow raincoat, and locks pendingCold only at threshold', () => {
  // Unprotected in heavy rain reaches threshold in ~38 seconds
  const unprotected = createInitialColdExposureState();
  for (let i = 0; i < 42 * 10; i++) {
    stepRainColdExposure(
      unprotected,
      { rainIntensity: 1.0, isInsideCabin: false, wearingRaincoat: false },
      0.1
    );
  }
  assert.equal(unprotected.pendingCold, true);
  assert.equal(unprotected.exposure, COLD_EXPOSURE_THRESHOLD);

  // Even entering cabin afterward does NOT undo pendingCold once threshold was crossed
  stepRainColdExposure(
    unprotected,
    { rainIntensity: 0, isInsideCabin: true, wearingRaincoat: false },
    0.25
  );
  assert.equal(unprotected.pendingCold, true);

  // With yellow raincoat: normal 45s outing in heavy rain keeps exposure well below threshold
  const protectedBrief = createInitialColdExposureState();
  for (let i = 0; i < 45 * 10; i++) {
    stepRainColdExposure(
      protectedBrief,
      { rainIntensity: 1.0, isInsideCabin: false, wearingRaincoat: true },
      0.1
    );
  }
  assert.equal(protectedBrief.pendingCold, false);
  assert.ok(
    protectedBrief.exposure > 5 && protectedBrief.exposure < 25,
    `Expected raincoat brief trip exposure to remain low, got ${protectedBrief.exposure}`
  );

  // Entering cabin before threshold decays accumulated dampness back to zero
  for (let i = 0; i < 10 * 10; i++) {
    stepRainColdExposure(
      protectedBrief,
      { rainIntensity: 1.0, isInsideCabin: true, wearingRaincoat: true },
      0.1
    );
  }
  assert.equal(protectedBrief.exposure, 0);
  assert.equal(protectedBrief.pendingCold, false);

  // Abusing prolonged all-night heavy rain EVEN with raincoat still eventually reaches threshold
  const protectedAbuse = createInitialColdExposureState();
  for (let i = 0; i < 400 * 10; i++) {
    stepRainColdExposure(
      protectedAbuse,
      { rainIntensity: 1.0, isInsideCabin: false, wearingRaincoat: true },
      0.1
    );
  }
  assert.equal(protectedAbuse.pendingCold, true);
  assert.equal(protectedAbuse.exposure, COLD_EXPOSURE_THRESHOLD);
});

test('day transition activates cold from pendingCold, self-cures after 3 nights, and rolls valid sneeze delays', () => {
  const state = createInitialColdExposureState();
  state.exposure = 100;
  state.pendingCold = true;

  const morningSick = resolveDayTransitionCold(state);
  assert.equal(morningSick.becameCold, true);
  assert.equal(morningSick.hasCold, true);
  assert.equal(morningSick.recovered, false);
  assert.equal(morningSick.coldNightsRemaining, COLD_DURATION_NIGHTS);
  assert.equal(state.hasCold, true);
  assert.equal(state.pendingCold, false);
  assert.equal(state.exposure, 0);
  assert.ok(COLD_WAKEUP_TOAST.includes('resfriado'));
  assert.ok(COLD_WAKEUP_TOAST.toLowerCase().includes('chá quente'));

  // Untreated cold persists across nights 1 -> 2 -> 3 and cures cleanly after 3 nights
  const night1 = resolveDayTransitionCold(state);
  assert.equal(night1.hasCold, true);
  assert.equal(night1.recovered, false);
  assert.equal(night1.coldNightsRemaining, 2);

  const night2 = resolveDayTransitionCold(state);
  assert.equal(night2.hasCold, true);
  assert.equal(night2.recovered, false);
  assert.equal(night2.coldNightsRemaining, 1);

  const night3Cured = resolveDayTransitionCold(state);
  assert.equal(night3Cured.becameCold, false);
  assert.equal(night3Cured.hasCold, false);
  assert.equal(night3Cured.recovered, true);
  assert.equal(night3Cured.coldNightsRemaining, 0);
  assert.equal(state.hasCold, false);

  // Sneeze interval bounds
  assert.equal(rollNextSneezeDelay(() => 0), SNEEZE_MIN_INTERVAL_SEC);
  assert.equal(rollNextSneezeDelay(() => 1), SNEEZE_MAX_INTERVAL_SEC);
  const mid = rollNextSneezeDelay(() => 0.5);
  assert.ok(mid >= SNEEZE_MIN_INTERVAL_SEC && mid <= SNEEZE_MAX_INTERVAL_SEC);
});

test('sneeze startles nearby uncaptured fauna and leaves distant or captured critters undisturbed', () => {
  const nearRabbit: FaunaSneezeTarget = {
    captured: false,
    kind: 'rabbit',
    scaredTimer: 0,
    fleeDirX: 0,
    fleeDirZ: 0,
    interactable: { x: 4, z: 3 },
  };
  const nearOwl: FaunaSneezeTarget = {
    captured: false,
    kind: 'owl',
    scaredTimer: 0,
    fleeDirX: 0,
    fleeDirZ: 0,
    interactable: { x: 0, z: -6 },
  };
  const capturedFox: FaunaSneezeTarget = {
    captured: true,
    kind: 'fox',
    scaredTimer: 0,
    fleeDirX: 0,
    fleeDirZ: 0,
    interactable: { x: 1, z: 1 },
  };
  const distantDeer: FaunaSneezeTarget = {
    captured: false,
    kind: 'deer',
    scaredTimer: 0,
    fleeDirX: 0,
    fleeDirZ: 0,
    interactable: { x: 25, z: 0 },
  };

  const count = scareFaunaOnSneeze([nearRabbit, nearOwl, capturedFox, distantDeer], 0, 0, 12.5);
  assert.equal(count, 2);
  assert.ok(nearRabbit.scaredTimer > 5);
  assert.ok(Math.abs(nearRabbit.fleeDirX - 0.8) < 1e-6);
  assert.ok(Math.abs(nearRabbit.fleeDirZ - 0.6) < 1e-6);
  assert.ok(nearOwl.scaredTimer > 3);
  assert.equal(capturedFox.scaredTimer, 0);
  assert.equal(distantDeer.scaredTimer, 0);
});

test('cold indisposition applies subtle walk speed and stamina regen penalties without locking movement', () => {
  const colliders = createStaticColliders();
  const baseBody: PlayerBodyState = {
    x: 0,
    y: floorHeightAt(0, 20),
    z: 20,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: Math.PI,
    pitch: 0,
    grounded: true,
    coyoteTimer: 0.1,
    jumpBufferTimer: 0,
    walkDistance: 0,
    isMounted: false,
  };
  const coldBody: PlayerBodyState = { ...baseBody };

  let healthyStamina = 50;
  let coldStamina = 50;
  for (let i = 0; i < 60; i++) {
    const hRes = stepPlayerMovement(
      baseBody,
      {
        forward: 1,
        strafe: 0,
        sprint: false,
        jumpJustPressed: false,
        jumpHeld: false,
        ascend: 0,
        walkSpeedMult: 1,
        staminaRegenMult: 1,
      },
      1 / 60,
      colliders,
      healthyStamina
    );
    healthyStamina = hRes.stamina;

    const cRes = stepPlayerMovement(
      coldBody,
      {
        forward: 1,
        strafe: 0,
        sprint: false,
        jumpJustPressed: false,
        jumpHeld: false,
        ascend: 0,
        walkSpeedMult: COLD_WALK_SPEED_MULT,
        staminaRegenMult: COLD_STAMINA_REGEN_MULT,
      },
      1 / 60,
      colliders,
      coldStamina
    );
    coldStamina = cRes.stamina;
  }

  assert.ok(coldBody.z > 20 + 3, 'Cold walk speed should still move smoothly');
  assert.ok(baseBody.z > coldBody.z, 'Cold walk speed should cover slightly less distance');
  assert.ok(healthyStamina > coldStamina, 'Cold stamina regen should be slightly slower');
});

test('hot tea is sold in apothecary & cork shops up to 4, has 8-bit sneeze/tea audio, and adapts touch prompt', () => {
  let coins = 120;
  const upgrades = createInitialUpgrades();
  let consumables = createInitialConsumables();
  assert.equal(consumables.hotTeas, 0);

  // Purchase from travel_apothecary and flask_cork_shop up to 4
  const p1 = purchaseShopOffer('travel_apothecary', 'hot_tea', coins, upgrades, consumables);
  assert.equal(p1.ok, true);
  coins = p1.barkCoins;
  consumables = p1.consumables;
  assert.equal(consumables.hotTeas, 1);

  for (let i = 0; i < 3; i++) {
    const res = purchaseShopOffer('flask_cork_shop', 'hot_tea', coins, upgrades, consumables);
    assert.equal(res.ok, true);
    coins = res.barkCoins;
    consumables = res.consumables;
  }
  assert.equal(consumables.hotTeas, 4);

  const pCap = purchaseShopOffer('travel_apothecary', 'hot_tea', coins, upgrades, consumables);
  assert.equal(pCap.ok, false);
  assert.ok(pCap.message.includes('4/4'));

  // 8-bit sneeze & tea audio sequences and headless safety
  const sneezeSeq = getRetroSneezeSequence();
  assert.ok(sneezeSeq.length >= 2);
  const teaSeq = getRetroPotionConsumeSequence('tea');
  assert.ok(teaSeq.length >= 3);
  const audio = new GameAudio();
  assert.doesNotThrow(() => {
    audio.playSneeze();
    audio.playHotTeaDrink();
  });

  // Touch prompt adaptation for hot tea
  assert.equal(adaptControlPromptText('Aperte [H] para tomar Chá Quente.', 'touch'), 'Toque em Chá para tomar Chá Quente.');
});

test('persisted cold state saves and reloads exposure, pendingCold, hasCold, and sneezeCooldown', () => {
  const store = new Map<string, string>();
  const mockStorage: StorageLike = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => {
      store.set(k, v);
    },
  };

  assert.equal(loadPersistedColdState(mockStorage), null);

  savePersistedColdState(
    { exposure: 42.5, pendingCold: true, hasCold: true },
    31.25,
    mockStorage
  );
  const loaded = loadPersistedColdState(mockStorage);
  assert.deepEqual(loaded, {
    exposure: 42.5,
    pendingCold: true,
    hasCold: true,
    coldNightsRemaining: COLD_DURATION_NIGHTS,
    sneezeCooldown: 31.25,
  });
});

test('raincoat rack supports pickup, hanging back from inventory or while worn, cloth audio, and persistence', () => {
  // 1. Pick up from rack
  const picked = interactRaincoatRack(false, false);
  assert.equal(picked.action, 'picked_up');
  assert.equal(picked.hasRaincoat, true);
  assert.equal(picked.wearingRaincoat, false);
  assert.equal(picked.rackHasRaincoat, false);

  // 2. Hang back while carried in inventory
  const hungFromBag = interactRaincoatRack(true, false);
  assert.equal(hungFromBag.action, 'hung_up');
  assert.equal(hungFromBag.hasRaincoat, false);
  assert.equal(hungFromBag.wearingRaincoat, false);
  assert.equal(hungFromBag.rackHasRaincoat, true);
  assert.equal(hungFromBag.wasWearing, false);

  // 3. Hang back while currently wearing raincoat
  const hungWhileWearing = interactRaincoatRack(true, true);
  assert.equal(hungWhileWearing.action, 'hung_up');
  assert.equal(hungWhileWearing.hasRaincoat, false);
  assert.equal(hungWhileWearing.wearingRaincoat, false);
  assert.equal(hungWhileWearing.rackHasRaincoat, true);
  assert.equal(hungWhileWearing.wasWearing, true);

  // 4. Cloth rustle audio runs safely headless
  const audio = new GameAudio();
  assert.doesNotThrow(() => {
    audio.playRaincoatToggle(true);
    audio.playRaincoatToggle(false);
  });

  // 5. Persisted raincoat state saves/loads consistently and clamps impossible states
  const store = new Map<string, string>();
  const mockStorage: StorageLike = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => {
      store.set(k, v);
    },
  };
  assert.equal(loadPersistedRaincoatState(mockStorage), null);

  savePersistedRaincoatState(true, true, mockStorage);
  assert.deepEqual(loadPersistedRaincoatState(mockStorage), {
    hasRaincoat: true,
    wearingRaincoat: true,
  });

  // If hasRaincoat is false, wearingRaincoat must stay false even if passed true
  savePersistedRaincoatState(false, true, mockStorage);
  assert.deepEqual(loadPersistedRaincoatState(mockStorage), {
    hasRaincoat: false,
    wearingRaincoat: false,
  });

  // 6. Touch prompt adaptation for new coat rack prompts
  assert.equal(
    adaptControlPromptText('[E] Tirar e pendurar Capa de Chuva', 'touch'),
    'Interagir: Tirar e pendurar Capa de Chuva'
  );
  assert.equal(
    adaptControlPromptText('[E] Pendurar Capa de Chuva no cabideiro', 'touch'),
    'Interagir: Pendurar Capa de Chuva no cabideiro'
  );
});

import {
  buildFirestoreSavePayload,
  DEFAULT_AUDIO_VOLUME_SETTINGS,
  loadLocalProgressBackup,
  sanitizeSerializableProgress,
  saveLocalProgressBackup,
  type SerializableGameProgress,
} from './saveData';

test('saveData sanitizes progress, enforces raincoat & cold invariants, builds Firestore payload <= 40 keys, and persists guest fallback', () => {
  const sample: SerializableGameProgress = {
    day: 3,
    hourFloat: START_HOUR,
    score: 240,
    bestScore: 500,
    barkCoins: 85,
    upgrades: createInitialUpgrades(),
    consumables: { ...createInitialConsumables(), hotTeas: 2 },
    oilFlasks: 2,
    potionsCarried: 2,
    hasWateringCan: true,
    hasRaincoat: false,
    wearingRaincoat: true, // invalid without hasRaincoat; sanitizer must clamp to false
    coldState: { exposure: 999, pendingCold: false, hasCold: true },
    sneezeCooldown: 28,
    emptyFlasks: 1,
    completedDeliveriesCount: 4,
    tutorialCompleted: true,
    tutorialReturnedToCabin: true,
    activeContractOrderId: null,
    deliveries: createOrdersForDay(3, 5),
    ingredients: createEmptyIngredients(),
    seeds: createEmptySeeds(),
    craftedPotions: createEmptyPotions(),
    shelfSlots: createEmptyShelfSlots(),
    packedBoxes: createEmptyPackedBoxes(),
    gardenBeds: createInitialGardenBeds(),
    cauldronIngredients: [],
    discoveredIngredients: ['flor_orvalho'],
    discoveredRecipes: ['elixir_orvalho'],
    packingBenchPotionId: null,
    cabinOilCharges: MAX_CABIN_OIL_CHARGES,
    carryingPurchasedOilBarrel: false,
    settings: {
      headBobEnabled: true,
      ps1JitterEnabled: true,
      bottomHudHintsEnabled: true,
      muted: false,
      ...DEFAULT_AUDIO_VOLUME_SETTINGS,
      difficulty: 'normal',
      inputModePreference: 'auto',
      language: 'pt-BR',
    },
  };

  const sanitized = sanitizeSerializableProgress(sample);
  assert.ok(sanitized !== null);
  assert.equal(sanitized.wearingRaincoat, false);
  assert.equal(sanitized.coldState.exposure, COLD_EXPOSURE_THRESHOLD);
  assert.ok(Object.keys(sanitized).length <= 40);

  const payload = buildFirestoreSavePayload('user_abc_123', sample);
  assert.equal(payload.ownerId, 'user_abc_123');
  assert.equal(payload.schemaVersion, 1);
  assert.equal(payload.day, 3);
  assert.equal(payload.hasCold, true);
  assert.equal(payload.hasRaincoat, false);
  assert.equal(payload.wearingRaincoat, false);
  assert.ok(Object.keys(payload.snapshot).length <= 40);

  const store = new Map<string, string>();
  const mockStorage: StorageLike = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => {
      store.set(k, v);
    },
  };
  saveLocalProgressBackup('vespera_guest_save_v1', sanitized, mockStorage);
  const reloaded = loadLocalProgressBackup('vespera_guest_save_v1', mockStorage);
  assert.ok(reloaded !== null);
  assert.equal(reloaded.day, 3);
  assert.equal(reloaded.barkCoins, 85);
  assert.equal(reloaded.consumables.hotTeas, 2);
});

test('achievements unlock all 12 exploration and alchemy badges, sanitize invalid entries, and validate Firestore payload invariants', () => {
  const initial = createInitialAchievementState();
  assert.equal(BADGE_DEFINITIONS.length, 12);
  assert.equal(initial.unlockedIds.length, 0);

  // Step 1: Unlock exploration + early alchemy badges incrementally
  const step1 = evaluateAchievementUnlocks(
    {
      ...initial,
      stats: {
        ...initial.stats,
        flewDragonfly: true,
        totalDeliveries: 1,
        deliveredInRain: true,
        daysCompleted: 1,
        visitedTowns: ['mushroom_skylight', 'mirror_bridge', 'willow_root'],
        capturedSpecies: ['fox', 'deer', 'owl', 'boar'],
        potionsBrewed: 1,
        gardenHarvests: 1,
        curedColdWithTea: true,
      },
    },
    1700000000000
  );
  assert.equal(step1.newlyUnlocked.length, 9);
  assert.ok(step1.state.unlockedIds.includes('first_flight'));
  assert.ok(step1.state.unlockedIds.includes('valley_cartographer'));
  assert.ok(step1.state.unlockedIds.includes('storm_courier'));
  assert.ok(step1.state.unlockedIds.includes('wildlife_friend'));
  assert.ok(step1.state.unlockedIds.includes('warm_remedy'));

  // Re-evaluating the same state does not duplicate or re-emit unlocks
  const idempotent = evaluateAchievementUnlocks(step1.state, 1700000005000);
  assert.equal(idempotent.newlyUnlocked.length, 0);
  assert.equal(idempotent.state.unlockedIds.length, 9);

  // Step 2: Unlock remaining 3 alchemy badges (recipe_collector, master_alchemist, rare_essence)
  const step2 = evaluateAchievementUnlocks(
    {
      ...step1.state,
      stats: {
        ...step1.state.stats,
        discoveredIngredients: ['flor_orvalho', 'esporo_dourado'],
        discoveredRecipes: [
          'elixir_orvalho',
          'tonico_nevoa',
          'essencia_cinzas',
          'oleo_solar',
          'oleo_brasa',
          'oleo_cristalino',
          'oleo_cinzas',
          'cura_campestre',
          'frasco_suspiro',
          'tonico_agilidade',
        ],
      },
    },
    1700000010000
  );
  assert.equal(step2.newlyUnlocked.length, 3);
  assert.equal(step2.state.unlockedIds.length, 12);
  assert.deepEqual(
    step2.newlyUnlocked.map((b) => b.id).sort(),
    ['master_alchemist', 'rare_essence', 'recipe_collector']
  );

  // Sanitizer clamps negative/corrupt inputs and removes unknown IDs
  const sanitized = sanitizeAchievementState({
    unlockedIds: ['first_flight', 'bogus_badge', 'first_flight'],
    unlockedAt: { bogus_badge: 999 },
    stats: {
      totalDeliveries: -5,
      daysCompleted: 2.9,
      potionsBrewed: NaN,
      gardenHarvests: 3,
      flewDragonfly: 1,
      deliveredInRain: false,
      curedColdWithTea: false,
      visitedTowns: ['mirror_bridge', 'fake_town', 'mirror_bridge'],
      capturedSpecies: ['fox', 'dragon'],
      discoveredRecipes: ['elixir_orvalho', 'unknown_recipe'],
      discoveredIngredients: ['seiva_salgueiro', 'fake_ing'],
    },
  });
  assert.equal(sanitized.stats.totalDeliveries, 0);
  assert.equal(sanitized.stats.daysCompleted, 2);
  assert.equal(sanitized.stats.potionsBrewed, 0);
  assert.deepEqual(sanitized.stats.visitedTowns, ['mirror_bridge']);
  assert.deepEqual(sanitized.stats.capturedSpecies, ['fox']);
  assert.deepEqual(sanitized.stats.discoveredRecipes, ['elixir_orvalho']);
  assert.deepEqual(sanitized.stats.discoveredIngredients, ['seiva_salgueiro']);
  assert.ok(sanitized.unlockedIds.includes('first_flight'));
  assert.ok(sanitized.unlockedIds.includes('night_survivor'));
  assert.ok(sanitized.unlockedIds.includes('garden_keeper'));
  assert.ok(sanitized.unlockedIds.includes('rare_essence'));
  assert.equal(sanitized.unlockedIds.includes('bogus_badge' as never), false);
  assert.ok(typeof sanitized.unlockedAt.first_flight === 'number');

  // Firestore payload invariants match firestore.rules
  const payload = buildFirestoreAchievementsPayload('uid_badge_test', step2.state);
  assert.equal(payload.ownerId, 'uid_badge_test');
  assert.equal(payload.schemaVersion, 1);
  assert.equal(payload.unlockedCount, payload.unlockedIds.length);
  assert.ok(payload.unlockedCount <= 12);
  assert.ok(Object.keys(payload.stats).length <= 16);

  // Local storage round-trip
  const store = new Map<string, string>();
  const mockStorage: StorageLike = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => {
      store.set(k, v);
    },
  };
  saveLocalAchievementsBackup(GUEST_ACHIEVEMENTS_KEY, step2.state, mockStorage);
  const loaded = loadLocalAchievementsBackup(GUEST_ACHIEVEMENTS_KEY, mockStorage);
  assert.ok(loaded !== null);
  assert.equal(loaded.unlockedIds.length, 12);
  assert.equal(loaded.stats.curedColdWithTea, true);
});

test('pixel-art Sun and Moon adapt horizon tones, cycle 8 lunar phases, and animate crisp pixel frames', () => {
  // Sun elevation tones progress smoothly from horizon coral-orange to midday gold
  assert.equal(resolveSunToneForElevation(5), 'horizon_deep');
  assert.equal(resolveSunToneForElevation(32), 'sunset');
  assert.equal(resolveSunToneForElevation(68), 'golden');
  assert.equal(resolveSunToneForElevation(105), 'midday');

  // Lunar phases cycle across 8 days and wrap cleanly
  const seenNames = new Set<string>();
  for (let d = 1; d <= LUNAR_PHASE_COUNT; d++) {
    const p = resolveLunarPhaseForDay(d);
    assert.equal(p.index, d - 1);
    seenNames.add(p.name);
  }
  assert.equal(seenNames.size, LUNAR_PHASE_COUNT);
  assert.equal(resolveLunarPhaseForDay(2).name, 'Lua Cheia');
  assert.equal(resolveLunarPhaseForDay(2).illumination, 1.0);
  assert.equal(resolveLunarPhaseForDay(9).index, resolveLunarPhaseForDay(1).index);

  const capturePixels = (draw: (plotter: { setPixel: (x: number, y: number, c: string) => void }) => number) => {
    const map = new Map<string, string>();
    const count = draw({
      setPixel: (x, y, c) => {
        assert.ok(Number.isInteger(x) && x >= 0 && x < CELESTIAL_GRID_SIZE);
        assert.ok(Number.isInteger(y) && y >= 0 && y < CELESTIAL_GRID_SIZE);
        assert.match(c, /^#[0-9a-f]{6}$/i);
        map.set(`${x},${y}`, c);
      },
    });
    return { count, map };
  };

  // Sun body & halo animate pixel-by-pixel between Frame 0 and Frame 1 and tint by horizon elevation
  const sunMid0 = capturePixels((p) => paintPixelSunBody(p, 'midday', 0));
  const sunMid1 = capturePixels((p) => paintPixelSunBody(p, 'midday', 1));
  const sunHoriz0 = capturePixels((p) => paintPixelSunBody(p, 'horizon_deep', 0));
  const sunHalo0 = capturePixels((p) => paintPixelSunHalo(p, 'sunset', 0));
  assert.ok(sunMid0.count > 260);
  assert.ok(sunHalo0.count > 80);
  const sunDiffs = [...sunMid0.map.keys()].filter((k) => sunMid1.map.get(k) !== sunMid0.map.get(k)).length;
  assert.ok(sunDiffs >= 6, 'Sun rays/sparkles should animate between frame 0 and frame 1');
  assert.notEqual(sunMid0.map.get('19,19'), sunHoriz0.map.get('19,19'));

  // Moon body shows craters/highlight/earthshine across phases and nocturnal halo density scales with illumination
  const moonFull = capturePixels((p) => paintPixelMoonBody(p, resolveLunarPhaseForDay(2), 0));
  const moonCrescent = capturePixels((p) => paintPixelMoonBody(p, resolveLunarPhaseForDay(6), 0));
  const haloFull = capturePixels((p) => paintPixelMoonHalo(p, resolveLunarPhaseForDay(2), 0));
  const haloCrescent = capturePixels((p) => paintPixelMoonHalo(p, resolveLunarPhaseForDay(6), 0));
  assert.ok(moonFull.count > 220);
  assert.ok(haloFull.count > haloCrescent.count);
  const fullBrightPixels = [...moonFull.map.values()].filter((c) => c === '#f2f7ff' || c === '#ceddf7').length;
  const crescentBrightPixels = [...moonCrescent.map.values()].filter((c) => c === '#f2f7ff' || c === '#ceddf7').length;
  assert.ok(fullBrightPixels > crescentBrightPixels * 2);
});

test('cabin wake-up cutscene flows through sleeping on side, 2 first-person blinks, standing beside bed, and clean completion', () => {
  assert.ok(WAKE_CUTSCENE_TOTAL_DURATION >= 3.0 && WAKE_CUTSCENE_TOTAL_DURATION <= 5.0);
  assert.equal(getWakeCutscenePhase(0.2), 'sleeping');
  assert.equal(getWakeCutscenePhase(WAKE_SLEEP_DURATION + 0.1), 'blinking');
  assert.equal(getWakeCutscenePhase(WAKE_BLINK_END + 0.1), 'standing');
  assert.equal(getWakeCutscenePhase(WAKE_CUTSCENE_TOTAL_DURATION), 'inactive');

  // Stage 1: First-person lying on side on pillow with closed eyes and subtle breathing sway
  const sleepA = evaluateWakeCutscenePose(0.25);
  const sleepB = evaluateWakeCutscenePose(0.95);
  assert.equal(sleepA.phase, 'sleeping');
  assert.equal(sleepA.eyelidOpen, 0);
  assert.ok(sleepA.cameraPos.y < 1.0 && sleepA.cameraPos.y > 0.78);
  assert.ok(Math.abs(sleepA.cameraEuler.roll) > 1.0, 'Expected tilted side-lying camera roll');
  assert.notEqual(sleepA.breathingOffset, sleepB.breathingOffset);

  // Stage 2: First-person blinks twice (open -> close -> open -> close -> open) while still lying on side
  const firstOpen = evaluateWakeCutscenePose(1.6);
  const firstBlinkClosed = evaluateWakeCutscenePose(1.8);
  const secondOpen = evaluateWakeCutscenePose(2.1);
  const secondBlinkClosed = evaluateWakeCutscenePose(2.28);
  const fullyAwake = evaluateWakeCutscenePose(2.8);
  assert.ok(firstOpen.eyelidOpen > 0.5);
  assert.equal(firstBlinkClosed.eyelidOpen, 0);
  assert.ok(secondOpen.eyelidOpen > 0.7);
  assert.equal(secondBlinkClosed.eyelidOpen, 0);
  assert.equal(fullyAwake.eyelidOpen, 1);
  assert.equal(fullyAwake.blinkCountCompleted, 2);
  assert.ok(fullyAwake.wakeLightBoost > 0.25);
  assert.ok(Math.abs(fullyAwake.cameraEuler.roll) > 1.0, 'Expected player still lying on side when opening eyes');

  // Stage 3: Rises smoothly from side-lying to upright standing beside the bed
  const standingEnd = evaluateWakeCutscenePose(WAKE_CUTSCENE_TOTAL_DURATION);
  assert.equal(standingEnd.standProgress, 1);
  assert.ok(Math.abs(standingEnd.cameraPos.x - WAKE_STAND_POS.x) < 0.001);
  assert.ok(Math.abs(standingEnd.cameraPos.y - 1.28) < 0.001);
  assert.ok(Math.abs(standingEnd.cameraPos.z - WAKE_STAND_POS.z) < 0.001);
  assert.ok(Math.abs(standingEnd.cameraEuler.roll) < 0.001);
  assert.ok(Math.abs(standingEnd.cameraEuler.yaw - WAKE_STAND_POS.yaw) < 0.001);
  assert.ok(Math.abs(standingEnd.cameraEuler.pitch - WAKE_STAND_POS.pitch) < 0.001);

  // Standing spot must be completely free of bed/wall/furniture colliders
  const colliders = createStaticColliders();
  const resolved = resolveHorizontalCollision(
    WAKE_STAND_POS.x,
    groundHeightAt(WAKE_STAND_POS.x, WAKE_STAND_POS.z),
    WAKE_STAND_POS.z,
    PLAYER_RADIUS,
    colliders
  );
  assert.ok(Math.abs(resolved.x - WAKE_STAND_POS.x) < 0.001);
  assert.ok(Math.abs(resolved.z - WAKE_STAND_POS.z) < 0.001);

  // State stepper transitions cleanly and deactivates at total duration
  const state = createInitialWakeCutsceneState();
  state.active = true;
  state.phase = 'sleeping';
  const r1 = stepWakeCutscene(state, 1.5);
  assert.equal(r1.finished, false);
  assert.equal(state.phase, 'blinking');
  const r2 = stepWakeCutscene(state, 1.6);
  assert.equal(r2.finished, false);
  assert.equal(state.phase, 'standing');
  const r3 = stepWakeCutscene(state, 2.0);
  assert.equal(r3.finished, true);
  assert.equal(state.active, false);
  assert.equal(state.phase, 'inactive');
});

test('animateNightMonsterVisual tracks player gaze on red-eyed shadow_puller and drives archetype animations', () => {
  const mkMockVisual = (archetype: NightMonsterVisual['sim']['archetype']): NightMonsterVisual => {
    const coreMat = new THREE.MeshLambertMaterial({ color: 0xff2238 });
    const haloMat = new THREE.MeshBasicMaterial({ color: 0xff2238, transparent: true });
    const disguiseGroup = new THREE.Group();
    disguiseGroup.add(new THREE.Group());
    return {
      sim: createMonsterSimState(`test-${archetype}`, archetype, 0, 10),
      group: new THREE.Group(),
      coreMesh: new THREE.Mesh(),
      coreMat,
      haloMesh: new THREE.Mesh(),
      haloMat,
      torsoGroup: new THREE.Group(),
      headGroup: new THREE.Group(),
      eyeTrackGroup: new THREE.Group(),
      jawGroup: new THREE.Group(),
      leftArm: new THREE.Group(),
      rightArm: new THREE.Group(),
      disguiseGroup,
      wingMeshes: [],
      phase: 1.25,
      eyeOffsetY: 2.4,
    };
  };

  // 1. Vulto Preto de Olhos Vermelhos (shadow_puller) tracks player above/to the right & pulses while frozen
  const shadow = mkMockVisual('shadow_puller');
  shadow.sim.state = 'frozen';
  shadow.sim.yaw = Math.PI; // facing away/angled relative to player
  animateNightMonsterVisual(shadow, 0, 4, 6.4, 14, 1.0);
  assert.ok(shadow.eyeTrackGroup && Math.abs(shadow.eyeTrackGroup.rotation.y) > 0.1, 'Expected horizontal eye tracking toward player');
  assert.ok(shadow.eyeTrackGroup && shadow.eyeTrackGroup.rotation.x < -0.1, 'Expected upward pitch eye tracking toward elevated player');
  assert.ok(shadow.coreMat.emissiveIntensity > 1.0, 'Expected glowing crimson eye intensity even when frozen');

  // 2. Spore crawler reveals chitinous spider legs & tilts cap on telegraph/leap
  const spore = mkMockVisual('spore_crawler');
  spore.sim.state = 'idle';
  animateNightMonsterVisual(spore, 0, 0, 1.7, 0, 2.0);
  assert.equal(spore.disguiseGroup?.visible, false);
  spore.sim.state = 'telegraph';
  animateNightMonsterVisual(spore, 0, 0, 1.7, 0, 2.2);
  assert.equal(spore.disguiseGroup?.visible, true);
  assert.ok((spore.headGroup?.rotation.x ?? 0) < -0.2);

  // 3. Moss statue stays dead still when frozen, twitches in stalking
  const statue = mkMockVisual('moss_statue');
  statue.sim.state = 'frozen';
  animateNightMonsterVisual(statue, 0, 0, 1.7, 0, 1.0);
  assert.equal(statue.coreMat.emissiveIntensity, 0.45);
  assert.equal(statue.torsoGroup?.rotation.z, 0);
  statue.sim.state = 'stalking';
  animateNightMonsterVisual(statue, 0, 0, 1.7, 0, 1.5);
  assert.ok(statue.coreMat.emissiveIntensity > 1.5);
});

test('formatDayDeliveriesHudLine formats day and singular/plural delivered order count cleanly', () => {
  assert.equal(formatDayDeliveriesHudLine(1, 0), 'Dia 1 · 0 Pedidos Entregues');
  assert.equal(formatDayDeliveriesHudLine(1, 1), 'Dia 1 · 1 Pedido Entregue');
  assert.equal(formatDayDeliveriesHudLine(2, 3), 'Dia 2 · 3 Pedidos Entregues');
  assert.equal(formatDayDeliveriesHudLine(0, -4), 'Dia 1 · 0 Pedidos Entregues');
});

test('computeCabinWindowAppearance reflects time of day, storm rain, and open/closed curtains', () => {
  const afternoonOpen = computeCabinWindowAppearance(14.5, 0, true, 0);
  const afternoonClosed = computeCabinWindowAppearance(14.5, 0, false, 0);
  const nightOpen = computeCabinWindowAppearance(23.0, 0, true, 0);
  const stormFlash = computeCabinWindowAppearance(23.0, 0.9, true, 0.85);

  assert.ok(afternoonOpen.glassEmissiveIntensity > nightOpen.glassEmissiveIntensity);
  assert.ok(afternoonOpen.bounceIntensity > afternoonClosed.bounceIntensity * 3);
  assert.ok(stormFlash.glassEmissiveIntensity > nightOpen.glassEmissiveIntensity);
});

test('cabin central lamp pull cord applies downward tug, damped swing, and gentle idle breeze', () => {
  const phys = createCabinLampPullPhysics();
  impulseCabinLampPull(phys, 1);
  assert.ok(phys.cordPullOffset < -0.05);
  assert.ok(Math.abs(phys.cordVelZ) > 0.5);
  assert.ok(Math.abs(phys.lampVelZ) > 0.1);

  for (let i = 0; i < 40; i++) {
    stepCabinLampPullPhysics(phys, 0.016, i * 0.016);
  }
  const swingMid = Math.hypot(phys.cordAngleZ, phys.cordAngleX);
  assert.ok(swingMid > 0.005);

  for (let i = 40; i < 280; i++) {
    stepCabinLampPullPhysics(phys, 0.016, i * 0.016);
  }
  assert.ok(Math.abs(phys.cordPullOffset) < 0.01, 'Pull offset rebounds smoothly');
  assert.ok(Math.abs(phys.lampAngleZ) < 0.05, 'Lamp swing settles into soft ambient breeze');
});

test('cabin door collider blocks doorway when closed and clears passage when opened', () => {
  const doorCollider = createCabinDoorCollider();
  const colliders = [...createStaticColliders(), doorCollider];

  // Closed door (openProgress = 0): blocks walking out through z = 3.45
  syncCabinDoorCollider(doorCollider, 0);
  const closedBody: PlayerBodyState = {
    x: 0,
    y: groundHeightAt(0, 2.2),
    z: 2.2,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: Math.PI,
    pitch: 0,
    grounded: true,
    coyoteTimer: 0.1,
    jumpBufferTimer: 0,
    walkDistance: 0,
    isMounted: false,
  };
  for (let i = 0; i < 45; i++) {
    stepPlayerMovement(
      closedBody,
      { forward: 1, strafe: 0, sprint: false, jumpJustPressed: false, jumpHeld: false, ascend: 0 },
      1 / 60,
      colliders,
      100
    );
  }
  assert.ok(
    closedBody.z < 3.25,
    `Expected closed cabin door to block exit, got z=${closedBody.z}`
  );

  // Open door (openProgress >= 0.65): allows walking freely onto porch
  syncCabinDoorCollider(doorCollider, 1);
  for (let i = 0; i < 45; i++) {
    stepPlayerMovement(
      closedBody,
      { forward: 1, strafe: 0, sprint: false, jumpJustPressed: false, jumpHeld: false, ascend: 0 },
      1 / 60,
      colliders,
      100
    );
  }
  assert.ok(
    closedBody.z > 4.0,
    `Expected open cabin door to allow exit onto porch, got z=${closedBody.z}`
  );
});

test('cabin door animation swings smoothly and excites dragonfly+mushroom keychain pendulum', () => {
  const phys = createCabinDoorAndKeychainPhysics(false);
  assert.equal(phys.openProgress, 0);
  assert.equal(phys.isOpen, false);

  phys.isOpen = true;
  let peakSwing = 0;
  for (let i = 0; i < 40; i++) {
    stepCabinDoorAndKeychainPhysics(phys, 0.016, i * 0.016);
    peakSwing = Math.max(peakSwing, Math.hypot(phys.keychainAngleX, phys.keychainAngleZ));
  }
  assert.ok(phys.openProgress > 0.85, `Expected door to open smoothly, got ${phys.openProgress}`);
  assert.ok(peakSwing > 0.03, `Expected door motion to swing keychain, got peakSwing=${peakSwing}`);

  for (let i = 40; i < 280; i++) {
    stepCabinDoorAndKeychainPhysics(phys, 0.016, i * 0.016);
  }
  assert.ok(phys.openProgress > 0.995);
  assert.ok(
    Math.hypot(phys.keychainAngleX, phys.keychainAngleZ) < 0.08,
    'Expected keychain pendulum to damp into gentle ambient sway'
  );

  phys.isOpen = false;
  for (let i = 280; i < 400; i++) {
    stepCabinDoorAndKeychainPhysics(phys, 0.016, i * 0.016);
  }
  assert.ok(phys.openProgress < 0.01, `Expected door to close cleanly, got ${phys.openProgress}`);
});

test('parcel_thief steals box on contact, flees slower than player sprint, and restores intact on [E] or touch', () => {
  const thief = createMonsterSimState('thief-1', 'parcel_thief', 0, 1.5);
  const startEv = stepMonsterAI(
    thief,
    {
      x: 0,
      z: 0,
      forwardX: 0,
      forwardZ: 1,
      speed: 3,
      lookDelta: 0,
      lanternState: 'low',
      isMounted: false,
      inCabin: false,
      speedMult: 1.5,
      hasParcelBox: true,
      playerAltitude: 0,
    },
    0.1
  );
  assert.equal(startEv.stoleParcelBox, true);
  assert.equal(thief.state, 'fleeing');

  // Step thief fleeing and verify speed < SPRINT_SPEED (8.6 m/s) even with high speedMult
  const prevX = thief.x;
  const prevZ = thief.z;
  const dt = 0.25;
  stepMonsterAI(
    thief,
    {
      x: 0,
      z: 0,
      forwardX: 0,
      forwardZ: 1,
      speed: SPRINT_SPEED,
      lookDelta: 0,
      lanternState: 'strong',
      isMounted: false,
      inCabin: false,
      speedMult: 1.5,
      hasParcelBox: false,
      playerAltitude: 0,
    },
    dt
  );
  const fleeSpeed = Math.hypot(thief.x - prevX, thief.z - prevZ) / dt;
  assert.ok(
    fleeSpeed > 1 && fleeSpeed < SPRINT_SPEED,
    `Expected parcel_thief flee speed < SPRINT_SPEED (${SPRINT_SPEED}), got ${fleeSpeed.toFixed(2)}`
  );

  // Catch up within 3.85m and press [E] -> recovers parcel intact
  const recEv = stepMonsterAI(
    thief,
    {
      x: thief.x,
      z: thief.z - 2.4,
      forwardX: 0,
      forwardZ: 1,
      speed: SPRINT_SPEED,
      lookDelta: 0,
      lanternState: 'strong',
      isMounted: false,
      inCabin: false,
      speedMult: 1,
      hasParcelBox: false,
      recoverParcelInput: true,
      playerAltitude: 0,
    },
    0.1
  );
  assert.equal(recEv.recoveredParcelBox, true);
  assert.equal(thief.state, 'scared');
  for (let i = 0; i < 30; i++) {
    stepMonsterAI(
      thief,
      {
        x: 0,
        z: 0,
        forwardX: 0,
        forwardZ: 1,
        speed: 0,
        lookDelta: 0,
        lanternState: 'low',
        isMounted: false,
        inCabin: false,
        speedMult: 1,
        hasParcelBox: true,
        playerAltitude: 0,
      },
      0.1
    );
  }
  assert.equal(thief.state, 'passing');
});

test('computeForwardMonsterSpawn never places monsters behind the player travel direction', () => {
  const dirs = [
    { x: 0, z: 1 },
    { x: 1, z: 0 },
    { x: -Math.SQRT1_2, z: -Math.SQRT1_2 },
    { x: 0.6, z: -0.8 },
  ];
  for (const dir of dirs) {
    // Even if routePointAhead is accidentally behind player, spawn stays in front cone
    const sp = computeForwardMonsterSpawn({
      playerX: 10,
      playerZ: -15,
      moveDirX: dir.x,
      moveDirZ: dir.z,
      forwardDist: 16,
      lateralOffset: 4,
      routePointAhead: { x: 10 - dir.x * 20, z: -15 - dir.z * 20, tx: dir.x, tz: dir.z },
    });
    const dx = sp.x - 10;
    const dz = sp.z - -15;
    const dist = Math.hypot(dx, dz);
    const dot = (dx * dir.x + dz * dir.z) / dist;
    assert.ok(dist >= 10, `Expected minimum forward spawn distance, got ${dist.toFixed(2)}`);
    assert.ok(dot >= 0.65, `Expected spawn strictly inside front cone (dot >= 0.65), got ${dot.toFixed(3)}`);
  }
});

test('day progression locks hostiles on tutorial and days 1-2, and unlocks mixed threats + eerie sightings on day 3+', () => {
  let seed = 4242;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Days 1 and 2 (plus unfinished tutorial on any day): strictly zero hostile monsters
  for (const [label, opts] of [
    ['day 1', { day: 1, tutorialCompleted: true }],
    ['day 2', { day: 2, tutorialCompleted: true }],
    ['unfinished tutorial on day 4', { day: 4, tutorialCompleted: false }],
  ] as const) {
    assert.equal(areHostileMonstersUnlocked(4, opts), false, `${label} must lock hostiles`);
    for (let i = 0; i < 60; i++) {
      const dir = i % 2 === 0 ? 'outbound' : 'inbound';
      const plan = generateRouteEncounterPlan(4, rng, 1, { ...opts, direction: dir });
      for (const tid of ['mushroom_skylight', 'mirror_bridge', 'willow_root'] as const) {
        assert.ok(plan[tid].length >= 0 && plan[tid].length <= 3);
        for (const slot of plan[tid]) {
          assert.equal(
            isHostileArchetype(slot.archetype),
            false,
            `${label} spawned hostile ${slot.archetype}`
          );
        }
      }
    }
  }

  // Day 3+ with tutorial completed: intense threats including jumpscare_stalker mixed with eerie sightings
  assert.equal(areHostileMonstersUnlocked(4, { day: 3, tutorialCompleted: true }), true);
  const day3Outbound = new Set<string>();
  const day3Inbound = new Set<string>();
  for (let i = 0; i < 120; i++) {
    const outPlan = generateRouteEncounterPlan(4, rng, 1, {
      day: 3,
      direction: 'outbound',
      tutorialCompleted: true,
    });
    const inPlan = generateRouteEncounterPlan(4, rng, 1, {
      day: 3,
      direction: 'inbound',
      tutorialCompleted: true,
    });
    for (const tid of ['mushroom_skylight', 'mirror_bridge', 'willow_root'] as const) {
      assert.ok(outPlan[tid].length <= 3);
      assert.ok(inPlan[tid].length <= 3);
      outPlan[tid].forEach((s) => day3Outbound.add(s.archetype));
      inPlan[tid].forEach((s) => day3Inbound.add(s.archetype));
    }
  }
  assert.ok(day3Outbound.has('jumpscare_stalker'), 'Day 3 outbound should include jumpscare_stalker');
  assert.ok(day3Inbound.has('jumpscare_stalker'), 'Day 3 inbound should include jumpscare_stalker');
  assert.ok(
    [...day3Outbound, ...day3Inbound].some((a) =>
      ['distant_silhouette', 'peeking_gnome', 'tall_big_eyes', 'smooth_watcher'].includes(a)
    ),
    'Day 3+ should mix uncanny harmless sightings alongside hostiles'
  );
});

test('jumpscare_stalker catches player and GameAudio scream/cry runs continuously until stopped', () => {
  const stalker = createMonsterSimState('stalker-1', 'jumpscare_stalker', 0, 1.5);
  const ev = stepMonsterAI(
    stalker,
    {
      x: 0,
      z: 0,
      forwardX: 0,
      forwardZ: 1,
      speed: 2,
      lookDelta: 0,
      lanternState: 'off',
      isMounted: false,
      inCabin: false,
      speedMult: 1,
      playerAltitude: 0,
    },
    0.1
  );
  assert.equal(ev.triggeredJumpscare, true);

  const audio = new GameAudio();
  assert.equal(audio.isJumpscareAudioPlaying(), false);
  audio.startJumpscareScreamCry();
  assert.equal(audio.isJumpscareAudioPlaying(), true);
  audio.stopJumpscareScreamCry();
  assert.equal(audio.isJumpscareAudioPlaying(), false);

  audio.startJumpscareScreamCry();
  audio.setMuted(true);
  assert.equal(audio.isJumpscareAudioPlaying(), false);
  audio.dispose();
});

test('outdoor rain audio profile stays warm, lowpass-muffled, and free of sharp high-frequency hiss', () => {
  const dry = computeRainAudioProfile(0, true);
  assert.equal(dry.lightGain, 0);
  assert.equal(dry.heavyGain, 0);

  const lightOut = computeRainAudioProfile(0.35, true);
  const stormOut = computeRainAudioProfile(1.0, true);
  const stormIn = computeRainAudioProfile(1.0, false);

  assert.ok(lightOut.lightFilterHz <= 550, `Expected muffled outdoor light cutoff <= 550Hz, got ${lightOut.lightFilterHz}`);
  assert.ok(stormOut.lightFilterHz <= 550, `Expected muffled outdoor storm cutoff <= 550Hz, got ${stormOut.lightFilterHz}`);
  assert.ok(stormOut.heavyFilterHz <= 320, `Expected warm low outdoor heavy cutoff <= 320Hz, got ${stormOut.heavyFilterHz}`);
  assert.ok(stormIn.lightGain < stormOut.lightGain);
  assert.ok(stormIn.lightFilterHz < stormOut.lightFilterHz);
});

test('buildNightMonsters includes parcel_thief (with carried box visual while fleeing) and jumpscare_stalker', () => {
  const monsters = buildNightMonsters({
    mats: {
      makeMat: (params: THREE.MeshLambertMaterialParameters) => new THREE.MeshLambertMaterial(params),
    } as never,
    trackGeo: (g) => g,
    trackMat: (m) => m,
    trackTex: (t) => t,
  });
  const thief = monsters.find((m) => m.sim.archetype === 'parcel_thief');
  const stalker = monsters.find((m) => m.sim.archetype === 'jumpscare_stalker');
  assert.ok(thief, 'parcel_thief visual should be built');
  assert.ok(stalker, 'jumpscare_stalker visual should be built');
  assert.ok(thief!.carriedParcelGroup, 'parcel_thief should include carriedParcelGroup');

  thief!.sim.state = 'idle';
  animateNightMonsterVisual(thief!, 0, 0, 1.7, 5, 0.5);
  assert.equal(thief!.carriedParcelGroup!.visible, false);

  thief!.sim.state = 'fleeing';
  animateNightMonsterVisual(thief!, 0, 0, 1.7, 5, 1.0);
  assert.equal(thief!.carriedParcelGroup!.visible, true);

  animateNightMonsterVisual(stalker!, 0, 0, 1.7, 5, 1.2);
  assert.ok(Number.isFinite(stalker!.group.position.y));
});

test('mounted dragonfly keeps full 1.0 scale while lowering sightline obstruction for clear forward view', () => {
  assert.equal(DRAGONFLY_MOUNT_SCALE, 1.0);
  const body: PlayerBodyState = {
    x: 0,
    y: 3.0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: -8,
    yaw: 0,
    pitch: 0,
    grounded: false,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    walkDistance: 0,
    isMounted: true,
  };
  const pose = computeMountedDragonflyPose(body, 0.5, 0);
  const camY = body.y + PLAYER_MOUNT_EYE_HEIGHT;
  const relForward = -(pose.z - body.z);
  const relY = pose.y - camY;
  const headSlope = (relY + 0.6 * pose.scale) / (relForward + 0.85 * pose.scale);
  assert.ok(
    headSlope <= -0.58,
    `Expected dragonfly head crown low near bottom rim (slope <= -0.58) to clear forest view, got ${headSlope.toFixed(3)}`
  );
});

test('jumpscare_stalker is strictly blocked on deliveries 1 and 2 even on day 3+, unlocking from delivery 3 onward', () => {
  let seed = 9191;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (const earlyDelivery of [1, 2]) {
    for (let day = 1; day <= 5; day++) {
      for (let i = 0; i < 40; i++) {
        const plan = generateRouteEncounterPlan(earlyDelivery, rng, 1, {
          day,
          direction: i % 2 === 0 ? 'outbound' : 'inbound',
        });
        for (const tid of ['mushroom_skylight', 'mirror_bridge', 'willow_root'] as const) {
          for (const slot of plan[tid]) {
            assert.notEqual(
              slot.archetype,
              'jumpscare_stalker',
              `jumpscare_stalker must never appear on delivery ${earlyDelivery} (day ${day})`
            );
          }
        }
      }
    }
  }

  // From 3rd delivery onward (delivery 3+), jumpscare_stalker unlocks as days progress
  let stalkerAppeared = false;
  for (let i = 0; i < 100; i++) {
    const plan = generateRouteEncounterPlan(3, rng, 1, {
      day: 3,
      direction: i % 2 === 0 ? 'outbound' : 'inbound',
    });
    for (const tid of ['mushroom_skylight', 'mirror_bridge', 'willow_root'] as const) {
      if (plan[tid].some((s) => s.archetype === 'jumpscare_stalker')) {
        stalkerAppeared = true;
      }
    }
  }
  assert.equal(stalkerAppeared, true, 'Expected jumpscare_stalker to be eligible from delivery 3 onward');
});

test('cabin cauldron hearth audio scales smoothly by 3D proximity, pans spatially, and quiets outside cabin', () => {
  const outside = computeCabinHearthAudioProfile({
    listenerX: CABIN_HEARTH_POS.x,
    listenerY: 1.68,
    listenerZ: CABIN_HEARTH_POS.z,
    inCabin: false,
  });
  assert.equal(outside.bedGain, 0);
  assert.equal(outside.crackleGainScale, 0);
  assert.equal(outside.spatialAttenuation, 0);

  const nearCauldron = computeCabinHearthAudioProfile({
    listenerX: CABIN_HEARTH_POS.x + 0.85,
    listenerY: 1.68,
    listenerZ: CABIN_HEARTH_POS.z + 0.75,
    listenerFwdX: 0,
    listenerFwdZ: -1,
    inCabin: true,
    cauldronActive: false,
    nightFactor: 0.5,
  });
  const acrossCabin = computeCabinHearthAudioProfile({
    listenerX: 1.8,
    listenerY: 1.68,
    listenerZ: 2.2,
    listenerFwdX: 0,
    listenerFwdZ: -1,
    inCabin: true,
    cauldronActive: false,
    nightFactor: 0.5,
  });
  const brewingNear = computeCabinHearthAudioProfile({
    listenerX: CABIN_HEARTH_POS.x + 0.85,
    listenerY: 1.68,
    listenerZ: CABIN_HEARTH_POS.z + 0.75,
    listenerFwdX: 0,
    listenerFwdZ: -1,
    inCabin: true,
    cauldronActive: true,
    nightFactor: 0.5,
  });

  assert.ok(nearCauldron.proximity > acrossCabin.proximity);
  assert.ok(nearCauldron.spatialAttenuation > acrossCabin.spatialAttenuation * 2.5);
  assert.ok(nearCauldron.bedFilterHz > acrossCabin.bedFilterHz);
  assert.ok(nearCauldron.crackleGainScale > acrossCabin.crackleGainScale);
  assert.ok(nearCauldron.stereoPan < -0.5, 'Facing -Z from doorway, cauldron hearth on cabin left should pan left');
  assert.ok(brewingNear.bedGain > nearCauldron.bedGain);
  assert.ok(nearCauldron.bedGain > 0.08 && nearCauldron.bedGain <= 0.16, 'Hearth fire volume should be clearly audible yet calm and cozy');
});

test('audio bus gain calculation applies boosted headroom, clamps volumes, and mutes cleanly', () => {
  assert.equal(MASTER_HEADROOM_BOOST, 3.25);
  assert.equal(SFX_BUS_BOOST, 1.35);
  assert.equal(AMBIENCE_BUS_BOOST, 1.45);
  assert.equal(VOICES_BUS_BOOST, 1.35);

  assert.ok(MASTER_LIMITER_CONFIG.threshold < 0 && MASTER_LIMITER_CONFIG.threshold >= -12);
  assert.ok(MASTER_LIMITER_CONFIG.ratio >= 8);
  assert.ok(MASTER_LIMITER_CONFIG.attack > 0 && MASTER_LIMITER_CONFIG.attack <= 0.01);

  assert.equal(shapeVolumeSliderCurve(0), 0);
  assert.equal(shapeVolumeSliderCurve(1), 1);
  assert.ok(shapeVolumeSliderCurve(0.5) > 0.5 && shapeVolumeSliderCurve(0.5) < 0.7);

  const full = computeAudioBusGains({
    muted: false,
    masterVolume: 1,
    sfxVolume: 0.8,
    ambienceVolume: 0.65,
    voicesVolume: 0.9,
  });
  assert.equal(full.masterGain, MASTER_HEADROOM_BOOST);
  assert.equal(full.sfxGain, shapeVolumeSliderCurve(0.8) * SFX_BUS_BOOST);
  assert.equal(full.ambienceGain, shapeVolumeSliderCurve(0.65) * AMBIENCE_BUS_BOOST);
  assert.equal(full.voicesGain, shapeVolumeSliderCurve(0.9) * VOICES_BUS_BOOST);

  const half = computeAudioBusGains({
    muted: false,
    masterVolume: 0.5,
    sfxVolume: 0.5,
    ambienceVolume: 0.5,
    voicesVolume: 0.5,
  });
  assert.ok(half.masterGain > 1.7 && half.masterGain < full.masterGain);
  assert.ok(half.sfxGain > 0.5 && half.sfxGain < SFX_BUS_BOOST);
  assert.ok(half.ambienceGain > 0.5 && half.ambienceGain < AMBIENCE_BUS_BOOST);
  assert.ok(half.voicesGain > 0.5 && half.voicesGain < VOICES_BUS_BOOST);

  const muted = computeAudioBusGains({
    muted: true,
    masterVolume: 1,
    sfxVolume: 1,
    ambienceVolume: 1,
    voicesVolume: 1,
  });
  assert.equal(muted.masterGain, 0);

  const clamped = computeAudioBusGains({
    muted: false,
    masterVolume: 4.5,
    sfxVolume: -0.4,
    ambienceVolume: Number.NaN,
    voicesVolume: 1.5,
  });
  assert.equal(clamped.masterGain, MASTER_HEADROOM_BOOST);
  assert.equal(clamped.sfxGain, 0);
  assert.equal(clamped.ambienceGain, AMBIENCE_BUS_BOOST);
  assert.equal(clamped.voicesGain, VOICES_BUS_BOOST);

  const audio = new GameAudio();
  audio.setVolumeSettings({
    masterVolume: 0.75,
    sfxVolume: 0.85,
    ambienceVolume: 0.6,
    voicesVolume: 0.95,
  });
  audio.playVolumePreview('sfx');
  audio.playVolumePreview('ambience');
  audio.playVolumePreview('voices');
  audio.dispose();
});

test('saveData defaults missing volume settings to 1 and clamps out-of-range volume inputs', () => {
  const legacySanitized = sanitizeSerializableProgress({
    day: 1,
    settings: {
      headBobEnabled: false,
      ps1JitterEnabled: false,
      muted: true,
      difficulty: 'normal',
      inputModePreference: 'pc',
    },
  });
  assert.ok(legacySanitized !== null);
  assert.equal(legacySanitized.settings.masterVolume, 1);
  assert.equal(legacySanitized.settings.sfxVolume, 1);
  assert.equal(legacySanitized.settings.ambienceVolume, 1);
  assert.equal(legacySanitized.settings.voicesVolume, 1);
  assert.equal(legacySanitized.settings.muted, true);

  const clampedSanitized = sanitizeSerializableProgress({
    day: 2,
    settings: {
      headBobEnabled: true,
      ps1JitterEnabled: true,
      muted: false,
      masterVolume: 2.8,
      sfxVolume: -0.5,
      ambienceVolume: 0.42,
      voicesVolume: Number.NaN,
      difficulty: 'normal',
      inputModePreference: 'auto',
    },
  });
  assert.ok(clampedSanitized !== null);
  assert.equal(clampedSanitized.settings.masterVolume, 1);
  assert.equal(clampedSanitized.settings.sfxVolume, 0);
  assert.equal(clampedSanitized.settings.ambienceVolume, 0.42);
  assert.equal(clampedSanitized.settings.voicesVolume, 1);
});

test('night forest whispers and daytime scattered nature sounds rotate without repetition and stay warm/spaced', () => {
  assert.ok(NIGHT_FOREST_SOUND_VARIANTS.includes('whisper_distant'));
  assert.ok(NIGHT_FOREST_SOUND_VARIANTS.includes('ghostly_sigh'));
  assert.ok(DAY_NATURE_SOUND_VARIANTS.includes('day_bird_soft'));
  assert.ok(DAY_NATURE_SOUND_VARIANTS.includes('day_cricket'));
  assert.ok(DAY_NATURE_SOUND_VARIANTS.includes('day_cicada'));

  let prevNight: (typeof NIGHT_FOREST_SOUND_VARIANTS)[number] | null = null;
  for (let i = 0; i < 40; i++) {
    const next: (typeof NIGHT_FOREST_SOUND_VARIANTS)[number] = selectNextAmbientVariant(
      NIGHT_FOREST_SOUND_VARIANTS,
      prevNight,
      (i * 0.27) % 1
    );
    assert.notEqual(next, prevNight, 'Night ambient variants should not repeat consecutively');
    prevNight = next;
  }

  let prevDay: (typeof DAY_NATURE_SOUND_VARIANTS)[number] | null = null;
  for (let i = 0; i < 40; i++) {
    const next: (typeof DAY_NATURE_SOUND_VARIANTS)[number] = selectNextAmbientVariant(
      DAY_NATURE_SOUND_VARIANTS,
      prevDay,
      (i * 0.31) % 1
    );
    assert.notEqual(next, prevDay, 'Day nature variants should not repeat consecutively');
    prevDay = next;
  }

  const pos = computeScatteredNaturePosition(10, 2, -5, 11, 24, Math.PI * 0.25, 2.5, 0.5, 0, -1);
  assert.ok(pos.distance >= 11 && pos.distance <= 24);
  assert.ok(pos.stereoPan >= -1 && pos.stereoPan <= 1);
  assert.equal(pos.y, 4.5);

  const dayOutdoors = computeDayNatureAudioProfile(0.1, true);
  assert.equal(dayOutdoors.active, true);
  assert.ok(dayOutdoors.intervalMinSec >= 3.0);
  assert.ok(dayOutdoors.intervalMaxSec <= 7.0);
  assert.ok(dayOutdoors.maxFilterHz <= 2500, 'Daytime nature filter cutoff must avoid harsh highs');

  const dayIndoors = computeDayNatureAudioProfile(0.1, false);
  assert.equal(dayIndoors.active, false);

  const nightOutdoors = computeDayNatureAudioProfile(0.85, true);
  assert.equal(nightOutdoors.active, false);
});

test('computeRaincoatReminderMessage alerts outdoors in rain without raincoat and resets cleanly when sheltered or dry', () => {
  const dry = computeRaincoatReminderMessage({
    rainIntensity: 0.05,
    inCabin: false,
    wearingRaincoat: false,
    hasRaincoat: true,
    isTouchControl: false,
    cooldownRemaining: 0,
  });
  assert.equal(dry.message, null);
  assert.equal(dry.resetCooldown, true);

  const indoors = computeRaincoatReminderMessage({
    rainIntensity: 0.8,
    inCabin: true,
    wearingRaincoat: false,
    hasRaincoat: true,
    isTouchControl: false,
    cooldownRemaining: 5,
  });
  assert.equal(indoors.message, null);
  assert.equal(indoors.resetCooldown, true);

  const wearing = computeRaincoatReminderMessage({
    rainIntensity: 0.8,
    inCabin: false,
    wearingRaincoat: true,
    hasRaincoat: true,
    isTouchControl: false,
    cooldownRemaining: 5,
  });
  assert.equal(wearing.message, null);
  assert.equal(wearing.resetCooldown, true);

  const pcWarn = computeRaincoatReminderMessage({
    rainIntensity: 0.5,
    inCabin: false,
    wearingRaincoat: false,
    hasRaincoat: true,
    isTouchControl: false,
    cooldownRemaining: 0,
  });
  assert.ok(pcWarn.message && !pcWarn.message.includes('[V]') && !pcWarn.message.toLowerCase().includes('botão'));

  const touchWarn = computeRaincoatReminderMessage({
    rainIntensity: 0.5,
    inCabin: false,
    wearingRaincoat: false,
    hasRaincoat: true,
    isTouchControl: true,
    cooldownRemaining: 0,
  });
  assert.ok(touchWarn.message && !touchWarn.message.toLowerCase().includes('botão'));

  const rackWarn = computeRaincoatReminderMessage({
    rainIntensity: 0.5,
    inCabin: false,
    wearingRaincoat: false,
    hasRaincoat: false,
    isTouchControl: false,
    cooldownRemaining: 0,
  });
  assert.ok(rackWarn.message && rackWarn.message.includes('cabideiro'));

  const throttled = computeRaincoatReminderMessage({
    rainIntensity: 0.5,
    inCabin: false,
    wearingRaincoat: false,
    hasRaincoat: true,
    isTouchControl: false,
    cooldownRemaining: 12,
  });
  assert.equal(throttled.message, null);
  assert.equal(throttled.resetCooldown, false);
});

test('Polaroid camera lens upgrades, zoom stepping, and centered subject framing work deterministically', () => {
  assert.equal(CAMERA_LENS_UPGRADES.length, 4);
  const std = getCameraZoomBounds(0);
  const astral = getCameraZoomBounds(3);
  assert.ok(astral.maxZoom > std.maxZoom);
  assert.equal(clampCameraZoom(99, 0), std.maxZoom);
  assert.equal(clampCameraZoom(0.2, 0), std.minZoom);

  const zUp = stepCameraZoom(1.0, 2, 0);
  assert.equal(zUp, Number((1.0 + 2 * std.step).toFixed(2)));
  const zDown = stepCameraZoom(zUp, -5, 0);
  assert.equal(zDown, std.minZoom);

  // Centered creature in crosshair wins over off-axis creature
  const result = evaluateCameraShotTargets(
    { x: 0, y: 1.7, z: 0 },
    { x: 0, y: 0, z: -1 },
    72,
    1.6,
    [
      { id: 'rabbit', x: 3.2, y: 0.6, z: -8, radius: 0.6 },
      { id: 'fox', x: 0.1, y: 1.5, z: -10, radius: 0.8 },
      { id: 'deer', x: 0, y: 1.5, z: 12, radius: 1.2 }, // behind camera
    ]
  );
  assert.ok(result.primaryTarget);
  assert.equal(result.primaryTarget.id, 'fox');
  assert.equal(result.allTargets.some((t) => t.id === 'deer'), false);

  // Higher zoom detects creatures farther away cleanly
  const farZoom1 = evaluateCameraShotTargets(
    { x: 0, y: 1.7, z: 0 },
    { x: 0, y: 0, z: -1 },
    72,
    1.0,
    [{ id: 'owl', x: 0, y: 2.0, z: -44, radius: 0.8 }]
  );
  const farZoom2 = evaluateCameraShotTargets(
    { x: 0, y: 1.7, z: 0 },
    { x: 0, y: 0, z: -1 },
    72,
    2.2,
    [{ id: 'owl', x: 0, y: 2.0, z: -44, radius: 0.8 }]
  );
  assert.equal(farZoom1.primaryTarget, null);
  assert.equal(farZoom2.primaryTarget?.id, 'owl');
});

test('3D Bestiary covers all 40 species, towns, and residents across 5 categories, index navigation, and discovery registration', () => {
  assert.equal(BESTIARY_CATEGORIES.length, 5);
  assert.equal(BESTIARY_TOTAL_ENTRIES, 40);
  assert.equal(BESTIARY_ENTRIES.length, 40);
  assert.equal(BESTIARY_TOTAL_SPREADS, 41); // Spread 0 Index + 40 entries

  assert.equal(clampBestiarySpread(-3), 0);
  assert.equal(clampBestiarySpread(999), 40);
  assert.equal(getBestiaryEntryForSpread(0), null);
  const firstEntry = getBestiaryEntryForSpread(1)!;
  assert.equal(firstEntry.category, 'hostile');
  assert.equal(getBestiarySpreadForEntry(firstEntry.id), 1);

  const reg = registerBestiaryPhotoSubjects(['fox'], ['fox', 'shadow_puller', 'bogus' as never]);
  assert.deepEqual(reg.newlyDiscoveredIds, ['shadow_puller']);
  assert.deepEqual(reg.updatedPhotoIds, ['fox', 'shadow_puller']);
  assert.equal(reg.alertMessage, 'Foto adicionada ao Bestiário');
  assert.ok(reg.nextIds.includes('fox') && reg.nextIds.includes('shadow_puller'));

  const rows = getBestiaryCategoryIndexRows(reg.nextIds);
  assert.equal(rows.length, 5);
  assert.equal(rows[0].startSpread, 1);
  assert.equal(rows[0].discoveredCount, 1);
  assert.equal(rows[2].discoveredCount, 1);
  assert.equal(rows[3].category.id, 'towns');
  assert.equal(rows[3].totalCount, 3);
  assert.equal(rows[4].category.id, 'residents');
  assert.equal(rows[4].totalCount, 15);
  for (const row of rows) {
    assert.equal(resolveIndexCategoryClick((row.uvYMin + row.uvYMax) * 0.5, reg.nextIds), row.startSpread);
  }
  assert.equal(resolveIndexCategoryClick(0.05, reg.nextIds), null);

  // saveData preserves bestiary, telephoto cameraLensLevel, and wide-angle level within 40-key limit
  const saved = sanitizeSerializableProgress({
    day: 2,
    upgrades: { ...createInitialUpgrades(), cameraLensLevel: 2, cameraWideAngleLevel: 3 },
    bestiary: {
      unlocked: true,
      discoveredIds: ['fox', 'fox', 'shadow_puller', 'invalid_id' as never],
      lastPage: 17,
    },
  });
  assert.ok(saved);
  assert.equal(saved.upgrades.cameraLensLevel, 2);
  assert.equal(saved.upgrades.cameraWideAngleLevel, 3);
  assert.equal(saved.bestiary?.unlocked, true);
  assert.deepEqual(saved.bestiary?.discoveredIds, ['fox', 'shadow_puller']);
  assert.equal(saved.bestiary?.lastPage, 17);
  assert.ok(Object.keys(saved).length <= 40);

  // Legacy saves without cameraWideAngleLevel default cleanly to 0
  const legacySaved = sanitizeSerializableProgress({
    day: 1,
    upgrades: { ...createInitialUpgrades(), cameraLensLevel: 1 },
  });
  assert.ok(legacySaved);
  assert.equal(legacySaved.upgrades.cameraWideAngleLevel, 0);

  // Headless audio calls for study kit, Polaroid shutter/develop, and book pages
  const audio = new GameAudio();
  assert.doesNotThrow(() => {
    audio.playStudyPickupClothAndStrap();
    audio.playPolaroidShutter();
    audio.playPolaroidDevelop();
    audio.playBestiaryBookToggle(true);
    audio.playBestiaryPageFlip();
    audio.playBestiaryBookToggle(false);
  });
  audio.dispose();
});

test('town vendor sells telephoto and wide-angle camera lens upgrades up to level 3, expanding zoom & FOV limits', () => {
  assert.equal(CAMERA_WIDE_ANGLE_UPGRADES.length, 4);
  let coins = 1200;
  let upgrades = createInitialUpgrades();
  const consumables = createInitialConsumables();

  assert.equal(upgrades.cameraLensLevel, 0);
  assert.equal(upgrades.cameraWideAngleLevel, 0);
  const initialBounds = getCameraZoomBounds(upgrades.cameraLensLevel, upgrades.cameraWideAngleLevel);
  assert.equal(initialBounds.minZoom, 1.0);
  assert.equal(initialBounds.maxZoom, 2.2);

  // Insufficient coins check for telephoto (cost 32) and wide-angle (cost 28)
  const failTele = purchaseShopOffer('map_stall', 'camera_telephoto', 10, upgrades, consumables);
  assert.equal(failTele.ok, false);
  const failWide = purchaseShopOffer('map_stall', 'camera_wide_angle', 10, upgrades, consumables);
  assert.equal(failWide.ok, false);

  // Upgrade Telephoto 1..3 -> maxZoom reaches 5.5x, then rejects level 4 at MÁXIMO
  for (let lvl = 1; lvl <= 3; lvl++) {
    const res = purchaseShopOffer('map_stall', 'camera_telephoto', coins, upgrades, consumables);
    assert.equal(res.ok, true);
    coins = res.barkCoins;
    upgrades = res.upgrades;
    assert.equal(upgrades.cameraLensLevel, lvl);
  }
  const teleMax = purchaseShopOffer('map_stall', 'camera_telephoto', coins, upgrades, consumables);
  assert.equal(teleMax.ok, false);
  assert.equal(
    SHOP_CATALOG.map_stall.offers.find((o) => o.id === 'camera_telephoto')!.statusLabel(upgrades, consumables),
    'MÁXIMO'
  );

  // Upgrade Wide-Angle 1..3 -> minZoom drops to 0.7x, then rejects level 4 at MÁXIMO
  for (let lvl = 1; lvl <= 3; lvl++) {
    const res = purchaseShopOffer('map_stall', 'camera_wide_angle', coins, upgrades, consumables);
    assert.equal(res.ok, true);
    coins = res.barkCoins;
    upgrades = res.upgrades;
    assert.equal(upgrades.cameraWideAngleLevel, lvl);
  }
  const wideMax = purchaseShopOffer('map_stall', 'camera_wide_angle', coins, upgrades, consumables);
  assert.equal(wideMax.ok, false);
  assert.equal(
    SHOP_CATALOG.map_stall.offers.find((o) => o.id === 'camera_wide_angle')!.statusLabel(upgrades, consumables),
    'MÁXIMO'
  );

  const combined = getCameraZoomBounds(upgrades.cameraLensLevel, upgrades.cameraWideAngleLevel);
  assert.equal(combined.minZoom, 0.7);
  assert.equal(combined.maxZoom, 5.5);

  // Stepping across 1.0x boundary navigates cleanly between 0.7x wide-angle and 5.5x telephoto
  let z = 1.0;
  z = stepCameraZoom(z, -3, upgrades.cameraLensLevel, upgrades.cameraWideAngleLevel);
  assert.equal(z, 0.7);
  assert.equal(getCameraFovForZoom(z), 100);

  z = stepCameraZoom(z, 3, upgrades.cameraLensLevel, upgrades.cameraWideAngleLevel);
  assert.equal(z, 1.0);
  assert.equal(getCameraFovForZoom(z), 70);

  z = stepCameraZoom(z, 1, upgrades.cameraLensLevel, upgrades.cameraWideAngleLevel);
  assert.equal(z, 1.5);
  assert.ok(getCameraFovForZoom(z) < 50);

  // Wide-angle 0.7x captures wide off-axis subjects (~44 deg) that 1.0x misses
  const wideSubject = [{ id: 'deer' as const, x: 9.8, y: 1.7, z: -10, radius: 0.7 }];
  const shotAt1x = evaluateCameraShotTargets(
    { x: 0, y: 1.7, z: 0 },
    { x: 0, y: 0, z: -1 },
    70,
    1.0,
    wideSubject
  );
  const shotAtWide = evaluateCameraShotTargets(
    { x: 0, y: 1.7, z: 0 },
    { x: 0, y: 0, z: -1 },
    70,
    0.7,
    wideSubject
  );
  assert.equal(shotAt1x.primaryTarget, null);
  assert.equal(shotAtWide.primaryTarget?.id, 'deer');
});

test('3D Bestiary uses >=1024x1280 crisp page resolution, [Z] Bestiary shortcut, and 4-stage 1.6s Polaroid neck-strap pickup', () => {
  assert.ok(BESTIARY_PAGE_CANVAS_WIDTH >= 1024);
  assert.ok(BESTIARY_PAGE_CANVAS_HEIGHT >= 1280);

  // Touch prompt adaptation maps [X] -> Câmera and [Z] -> Bestiário cleanly
  assert.equal(
    adaptControlPromptText(
      'Depois, use [X] para sacar a câmera e [Z] para abrir o Bestiário.',
      'touch'
    ),
    'Depois, toque em Câmera para fotografar e em Bestiário para ler.'
  );

  // 4 stages across 1.6s:
  // Stage 1 (0.0-0.4s): lifts from desk toward center FPP with overhead strap arch
  const s1Start = evaluateStudyPickupChoreography(0.01);
  const s1End = evaluateStudyPickupChoreography(0.38 / 1.6);
  assert.equal(s1Start.stage, 1);
  assert.equal(s1End.stage, 1);
  assert.ok(s1End.camPos[1] > s1Start.camPos[1]);
  assert.equal(s1Start.bookVisible, true);

  // Stage 2 (0.4-1.0s): rises over top of head/camera with enlarged open strap arch passing overhead
  const s2Mid = evaluateStudyPickupChoreography(0.75 / 1.6);
  const s2Late = evaluateStudyPickupChoreography(0.95 / 1.6);
  assert.equal(s2Mid.stage, 2);
  assert.ok(s2Mid.camPos[1] > 0.12);
  assert.ok(s2Mid.camPos[2] > -0.35);
  assert.ok(s2Mid.strapScale[0] > s1End.strapScale[0]);
  assert.ok(s2Late.strapScale[0] >= 1.6);
  assert.ok(s2Late.strapScale[1] >= 2.0);
  assert.ok(s2Late.strapRotX > 1.2);

  // Stage 3 (1.0-1.5s): descends smoothly toward chest with gentle pendulum swing and nape behind neck
  const s3Mid = evaluateStudyPickupChoreography(1.22 / 1.6);
  const s3Late = evaluateStudyPickupChoreography(1.46 / 1.6);
  assert.equal(s3Mid.stage, 3);
  assert.equal(s3Late.stage, 3);
  assert.ok(s3Late.camPos[1] < -0.4);
  assert.ok(Math.abs(s3Mid.camRot[2]) > 0.01);
  assert.equal(s3Late.bookVisible, false);

  const strapCrownWorldZ = (pose: ReturnType<typeof evaluateStudyPickupChoreography>) =>
    pose.camPos[2] + 0.242 * pose.strapScale[1] * Math.sin(pose.camRot[0] + pose.strapRotX);
  assert.ok(strapCrownWorldZ(s3Mid) > 0.05);
  assert.ok(strapCrownWorldZ(s3Late) > 0.05);

  // Stage 4 (1.5-1.6s): settles gently onto chest below FOV while nape remains behind neck
  const s4End = evaluateStudyPickupChoreography(0.99);
  assert.equal(s4End.stage, 4);
  assert.ok(s4End.camPos[1] <= -0.6);
  assert.ok(strapCrownWorldZ(s4End) > 0.05);
});

test('3D Bestiary uses HUD Google Font (Silkscreen), awaits document.fonts safely, and keeps right-page copy concise', async () => {
  assert.ok(BESTIARY_PIXEL_FONT_FAMILY.includes('Silkscreen'));
  assert.ok(BESTIARY_PIXEL_FONT_FAMILY.includes('Press Start 2P'));
  const loaded = await ensureBestiaryPixelFontLoaded();
  assert.equal(typeof loaded, 'boolean');

  for (const entry of BESTIARY_ENTRIES) {
    assert.ok(entry.lore.length <= 120, `lore too long for ${entry.id}: ${entry.lore.length}`);
    assert.ok(
      entry.survivalTip.length <= 135,
      `survivalTip too long for ${entry.id}: ${entry.survivalTip.length}`
    );
  }
});

test('cabin photo gallery board pins all discovered creature, town, resident & scenic Polaroids inside crisp non-overlapping grid slots', () => {
  assert.equal(PHOTO_GALLERY_MAX_SLOTS, 48);
  const slots = computePhotoGallerySlotLayouts(
    PHOTO_GALLERY_CANVAS_WIDTH,
    PHOTO_GALLERY_CANVAS_HEIGHT
  );
  assert.equal(slots.length, PHOTO_GALLERY_MAX_SLOTS);
  for (const slot of slots) {
    assert.ok(slot.centerX - slot.cardW / 2 > 0);
    assert.ok(slot.centerX + slot.cardW / 2 < PHOTO_GALLERY_CANVAS_WIDTH);
    assert.ok(slot.centerY - slot.cardH / 2 > 75);
    assert.ok(slot.centerY + slot.cardH / 2 < PHOTO_GALLERY_CANVAS_HEIGHT);
  }

  const fakeCanvas = {
    width: PHOTO_GALLERY_CANVAS_WIDTH,
    height: PHOTO_GALLERY_CANVAS_HEIGHT,
    getContext: () => null,
  } as unknown as HTMLCanvasElement;

  const emptyStats = drawCabinPhotoGalleryCanvas(fakeCanvas, [], {}, []);
  assert.deepEqual(emptyStats, { totalPinned: 0, creatureCount: 0, scenicCount: 0 });

  const scenic = Array.from({ length: MAX_SCENIC_POLAROID_PHOTOS }, (_, idx) => ({
    id: `scenic_${idx}`,
    label: `Floresta · Dia ${idx + 1}`,
    day: idx + 1,
    dataUrl: 'data:image/png;base64,AAA',
  }));
  const pins = buildPhotoGalleryPinEntries(['shadow_puller', 'fox', 'owl'], {}, scenic);
  assert.equal(pins.length, 3 + MAX_SCENIC_POLAROID_PHOTOS);
  assert.equal(pins[0].id, 'shadow_puller');
  assert.equal(pins[0].kind, 'bestiary');
  assert.equal(pins[3].kind, 'scenic');

  const populatedStats = drawCabinPhotoGalleryCanvas(
    fakeCanvas,
    ['shadow_puller', 'fox', 'owl'],
    {},
    scenic
  );
  assert.deepEqual(populatedStats, {
    totalPinned: 3 + MAX_SCENIC_POLAROID_PHOTOS,
    creatureCount: 3,
    scenicCount: MAX_SCENIC_POLAROID_PHOTOS,
  });

  // Full 40-entry Bestiary plus 6 scenic Polaroids fits cleanly within 48 corkboard slots
  const allEntryIds = BESTIARY_ENTRIES.map((e) => e.id);
  const fullStats = drawCabinPhotoGalleryCanvas(fakeCanvas, allEntryIds, {}, scenic);
  assert.equal(fullStats.totalPinned, BESTIARY_TOTAL_ENTRIES + MAX_SCENIC_POLAROID_PHOTOS);
  assert.equal(fullStats.creatureCount, BESTIARY_TOTAL_ENTRIES);
  assert.equal(fullStats.scenicCount, MAX_SCENIC_POLAROID_PHOTOS);
});

test('drawBestiarySpreadPages with drawText: false skips canvas text while preserving Polaroid card and silhouette', () => {
  const createSpyCanvas = () => {
    const texts: string[] = [];
    let rects = 0;
    const ctx = {
      imageSmoothingEnabled: true,
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      font: '',
      textAlign: 'left',
      letterSpacing: '0px',
      fillRect: () => {
        rects += 1;
      },
      strokeRect: () => {},
      clearRect: () => {},
      beginPath: () => {},
      moveTo: () => {},
      lineTo: () => {},
      stroke: () => {},
      save: () => {},
      restore: () => {},
      translate: () => {},
      rotate: () => {},
      scale: () => {},
      fillText: (txt: string) => {
        texts.push(txt);
      },
      measureText: (txt: string) => ({ width: txt.length * 10 }),
      drawImage: () => {},
      createLinearGradient: () => ({ addColorStop: () => {} }),
    };
    return {
      canvas: {
        width: BESTIARY_PAGE_CANVAS_WIDTH,
        height: BESTIARY_PAGE_CANVAS_HEIGHT,
        getContext: () => ctx,
      } as unknown as HTMLCanvasElement,
      texts,
      getRectCount: () => rects,
    };
  };

  // Spread 0 (Index): zero canvas fillText calls when drawText: false
  const left0 = createSpyCanvas();
  const right0 = createSpyCanvas();
  drawBestiarySpreadPages(left0.canvas, right0.canvas, 0, [], {}, { drawText: false });
  assert.equal(left0.texts.length, 0);
  assert.equal(right0.texts.length, 0);

  // Spread 1 (Undiscovered creature): Polaroid & black silhouette drawn on left, zero text on either page
  const left1 = createSpyCanvas();
  const right1 = createSpyCanvas();
  drawBestiarySpreadPages(left1.canvas, right1.canvas, 1, [], {}, { drawText: false });
  assert.equal(left1.texts.length, 0);
  assert.equal(right1.texts.length, 0);
  assert.ok(left1.getRectCount() > right1.getRectCount());

  // Legacy default (drawText omitted / true) continues drawing canvas text
  const leftDefault = createSpyCanvas();
  const rightDefault = createSpyCanvas();
  drawBestiarySpreadPages(leftDefault.canvas, rightDefault.canvas, 1, [], {});
  assert.ok(leftDefault.texts.includes('???'));
  assert.ok(rightDefault.texts.some((t) => t.includes('ESPÉCIE DESCONHECIDA')));
});

test('cabin bed is walkable, walls/ceiling block corner clipping, and photo gallery board is a solid collider', () => {
  const colliders = createStaticColliders();
  const makeBody = (x: number, y: number, z: number, yaw = 0): PlayerBodyState => ({
    x,
    y,
    z,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw,
    pitch: 0,
    grounded: true,
    coyoteTimer: 0.1,
    jumpBufferTimer: 0,
    walkDistance: 0,
    isMounted: false,
  });

  // 1. Jump from beside the bed (-1.25, 0, 2.2) onto the mattress (-X direction, yaw = Math.PI/2)
  const bedBody = makeBody(-1.25, 0, 2.2, Math.PI / 2);
  stepPlayerMovement(
    bedBody,
    { forward: 1, strafe: 0, sprint: false, jumpJustPressed: true, jumpHeld: true, ascend: 0 },
    1 / 60,
    colliders,
    100
  );
  for (let i = 0; i < 60; i++) {
    stepPlayerMovement(
      bedBody,
      { forward: 1, strafe: 0, sprint: false, jumpJustPressed: false, jumpHeld: true, ascend: 0 },
      1 / 60,
      colliders,
      100
    );
  }
  assert.equal(bedBody.grounded, true);
  assert.ok(Math.abs(bedBody.y - 0.75) < 0.02, `Expected player standing on bed top y=0.75, got ${bedBody.y}`);
  // Photo gallery board collider stops body from clipping into West wall/board at bed height
  assert.ok(
    bedBody.x >= -2.57 - 0.02,
    `Expected bed + photo gallery board + West wall to keep player inside cabin, got x=${bedBody.x}`
  );

  // 2. Repeatedly sprint & jump directly into West/Front wall corner from top of bed: never escape cabin walls
  const cornerBody = makeBody(-2.3, 0.75, 2.7, (3 * Math.PI) / 4); // facing (-X, +Z) wall corner
  const ceilingCap = cabinCeilingMaxYAt(-2.3, 2.7);
  for (let i = 0; i < 180; i++) {
    stepPlayerMovement(
      cornerBody,
      {
        forward: 1,
        strafe: 0,
        sprint: true,
        jumpJustPressed: i % 25 === 0,
        jumpHeld: true,
        ascend: 0,
        sprintBoostActive: true,
      },
      0.04,
      colliders,
      100
    );
    assert.ok(
      cornerBody.y <= ceilingCap + 0.01,
      `Expected player y=${cornerBody.y} clamped under cabin ceiling ${ceilingCap}`
    );
  }
  assert.ok(
    cornerBody.x >= -3.2 + PLAYER_RADIUS - 0.02 && cornerBody.z <= 3.2 - PLAYER_RADIUS + 0.02,
    `Expected player trapped safely inside cabin walls, got (${cornerBody.x}, ${cornerBody.z})`
  );

  // 3. Photo gallery board solid collider blocks horizontal penetration at wall height (y=0.75)
  const pushedFromBoard = resolveHorizontalCollision(-3.12, 0.75, 2.06, PLAYER_RADIUS, colliders);
  assert.ok(
    pushedFromBoard.x >= -3.02 + PLAYER_RADIUS - 0.01,
    `Expected photo gallery board to push player out to x >= ${-3.02 + PLAYER_RADIUS}, got ${pushedFromBoard.x}`
  );
});

test('cabin door solid OBB blocks sprint tunneling when closed and swings onto porch while staying solid', () => {
  const doorCollider = createCabinDoorCollider();
  const colliders = [...createStaticColliders(), doorCollider];

  // Closed door blocks even high-speed sprint-boost at large frame dt (0.05s) without tunneling
  syncCabinDoorCollider(doorCollider, 0);
  const sprintBody: PlayerBodyState = {
    x: 0,
    y: 0,
    z: 2.6,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: Math.PI,
    pitch: 0,
    grounded: true,
    coyoteTimer: 0.1,
    jumpBufferTimer: 0,
    walkDistance: 0,
    isMounted: false,
  };
  for (let i = 0; i < 40; i++) {
    stepPlayerMovement(
      sprintBody,
      {
        forward: 1,
        strafe: 0,
        sprint: true,
        jumpJustPressed: false,
        jumpHeld: false,
        ascend: 0,
        sprintBoostActive: true,
      },
      0.05,
      colliders,
      100
    );
  }
  assert.ok(
    sprintBody.z < 3.31 - PLAYER_RADIUS + 0.03,
    `Expected closed door to prevent sprint tunneling, got z=${sprintBody.z}`
  );

  // Partially open (openProgress = 0.28) still blocks center doorway
  syncCabinDoorCollider(doorCollider, 0.28);
  const partialCheck = resolveHorizontalCollision(0, 0, 3.45, PLAYER_RADIUS, colliders);
  assert.ok(
    Math.hypot(partialCheck.x - 0, partialCheck.z - 3.45) > 0.15,
    'Expected partially open door leaf to still obstruct doorway center'
  );

  // Fully open (openProgress = 1) clears doorway center (x=0.1, z=3.45) while swung-open door panel on porch remains solid
  syncCabinDoorCollider(doorCollider, 1);
  const centerClear = resolveHorizontalCollision(0.15, 0, 3.45, PLAYER_RADIUS, colliders);
  assert.ok(
    Math.abs(centerClear.x - 0.15) < 0.01 && Math.abs(centerClear.z - 3.45) < 0.01,
    `Expected doorway center to be passable when open, got (${centerClear.x}, ${centerClear.z})`
  );

  // Open door leaf extends along x ≈ -0.79, z ≈ 3.45..4.97 on porch and stays physically solid
  const openLeafPush = resolveHorizontalCollision(-0.78, 0, 4.25, PLAYER_RADIUS, colliders);
  assert.ok(
    Math.abs(openLeafPush.x - -0.78) > 0.3,
    `Expected swung-open door panel to stay solid on porch, got x=${openLeafPush.x}`
  );
});

test('parchment scroll animation unrolls from center cylinders, hides text until open, and rolls shut smoothly', () => {
  // 1. Roll positions start with top and bottom cylinders meeting in center (0px exposed sheet) and end at outer edges
  const closedRolls = computeScrollRollPositions(240, 17, 0);
  assert.equal(closedRolls.openBodyHeight, 0);
  assert.equal(closedRolls.topRollY + 17, closedRolls.bottomRollY);
  assert.equal(closedRolls.bottomRollY, 120);

  const openRolls = computeScrollRollPositions(240, 17, 1);
  assert.equal(openRolls.topRollY, 0);
  assert.equal(openRolls.bottomRollY, 240 - 17);
  assert.equal(openRolls.openBodyHeight, 240 - 34);

  // 2. Single scroll opening (Carta de Entregas): ease-out progress, text hidden until final instants
  const openStart = computeSingleScrollState('opening', 0, LIST_SCROLL_OPEN_MS, LIST_SCROLL_CLOSE_MS, 0);
  assert.equal(openStart.phase, 'opening');
  assert.equal(openStart.progress, 0);
  assert.equal(openStart.contentVisible, false);

  const openMid = computeSingleScrollState('opening', LIST_SCROLL_OPEN_MS * 0.5, LIST_SCROLL_OPEN_MS, LIST_SCROLL_CLOSE_MS, 0);
  assert.ok(openMid.progress > 0.75, `Expected ease-out progress > 0.75 at midpoint, got ${openMid.progress}`);
  assert.equal(openMid.contentVisible, false);

  const openEnd = computeSingleScrollState('opening', LIST_SCROLL_OPEN_MS, LIST_SCROLL_OPEN_MS, LIST_SCROLL_CLOSE_MS, 0);
  assert.equal(openEnd.phase, 'open');
  assert.equal(openEnd.progress, 1);
  assert.equal(openEnd.contentVisible, true);

  // 3. Closing: hides content immediately at 0ms and uses ease-in back to 0
  const closeStart = computeSingleScrollState('closing', 0, LIST_SCROLL_OPEN_MS, LIST_SCROLL_CLOSE_MS, 1);
  assert.equal(closeStart.phase, 'closing');
  assert.equal(closeStart.contentVisible, false);
  assert.equal(closeStart.progress, 1);

  const closeMid = computeSingleScrollState('closing', LIST_SCROLL_CLOSE_MS * 0.5, LIST_SCROLL_OPEN_MS, LIST_SCROLL_CLOSE_MS, 1);
  assert.equal(closeMid.contentVisible, false);
  assert.ok(closeMid.progress > 0.7 && closeMid.progress < 0.8, `Expected ease-in closing curve near 0.75, got ${closeMid.progress}`);

  const closeDone = computeSingleScrollState('closing', LIST_SCROLL_CLOSE_MS, LIST_SCROLL_OPEN_MS, LIST_SCROLL_CLOSE_MS, 1);
  assert.equal(closeDone.phase, 'closed');
  assert.equal(closeDone.progress, 0);
  assert.equal(closeDone.contentVisible, false);

  // 4. Rapid re-open mid-close resumes smoothly from current progress without snapping to 0
  const rapidReopen = computeSingleScrollState('opening', 0, LIST_SCROLL_OPEN_MS, LIST_SCROLL_CLOSE_MS, 0.55);
  assert.equal(rapidReopen.phase, 'opening');
  assert.ok(Math.abs(rapidReopen.progress - 0.55) < 0.01);
  assert.equal(rapidReopen.contentVisible, false);
});

test('order board 3 parchment scrolls open in 0.06s cascade and hide content immediately on close', () => {
  assert.equal(BOARD_SCROLL_STAGGER_MS, 60);

  // At t=0ms: all 3 scrolls start closed with hidden content
  const t0 = computeCascadeScrollsState('opening', 0, 3, BOARD_SCROLL_OPEN_MS, BOARD_SCROLL_STAGGER_MS, BOARD_SCROLL_CLOSE_MS);
  assert.equal(t0.phase, 'opening');
  assert.deepEqual(
    t0.items.map((it) => [it.progress, it.contentVisible]),
    [
      [0, false],
      [0, false],
      [0, false],
    ]
  );

  // At t=90ms: scroll 0 > scroll 1 > scroll 2 === 0 (due to 120ms delay on 3rd scroll)
  const t90 = computeCascadeScrollsState('opening', 90, 3, BOARD_SCROLL_OPEN_MS, BOARD_SCROLL_STAGGER_MS, BOARD_SCROLL_CLOSE_MS);
  assert.ok(t90.items[0].progress > t90.items[1].progress);
  assert.ok(t90.items[1].progress > 0);
  assert.equal(t90.items[2].progress, 0);
  assert.ok(t90.items.every((it) => !it.contentVisible));

  // At t=390ms: scroll 0 finished opening & revealed content; scroll 1 & 2 still finishing
  const t390 = computeCascadeScrollsState('opening', 390, 3, BOARD_SCROLL_OPEN_MS, BOARD_SCROLL_STAGGER_MS, BOARD_SCROLL_CLOSE_MS);
  assert.equal(t390.phase, 'opening');
  assert.equal(t390.items[0].contentVisible, true);
  assert.equal(t390.items[1].contentVisible, false);
  assert.equal(t390.items[2].contentVisible, false);

  // At t=500ms (380 + 120): all 3 scrolls open and readable
  const t500 = computeCascadeScrollsState('opening', 500, 3, BOARD_SCROLL_OPEN_MS, BOARD_SCROLL_STAGGER_MS, BOARD_SCROLL_CLOSE_MS);
  assert.equal(t500.phase, 'open');
  assert.ok(t500.items.every((it) => it.progress === 1 && it.contentVisible));

  // On close: all 3 immediately hide text and finish rolling closed at BOARD_SCROLL_CLOSE_MS
  const close0 = computeCascadeScrollsState('closing', 0, 3, BOARD_SCROLL_OPEN_MS, BOARD_SCROLL_STAGGER_MS, BOARD_SCROLL_CLOSE_MS);
  assert.equal(close0.phase, 'closing');
  assert.ok(close0.items.every((it) => !it.contentVisible && it.progress === 1));

  const closeDone = computeCascadeScrollsState('closing', BOARD_SCROLL_CLOSE_MS, 3, BOARD_SCROLL_OPEN_MS, BOARD_SCROLL_STAGGER_MS, BOARD_SCROLL_CLOSE_MS);
  assert.equal(closeDone.phase, 'closed');
  assert.ok(closeDone.items.every((it) => !it.contentVisible && it.progress === 0));
});

test('backpack inventory exposes healing potions & raincoat toggles, while tutorial exclusively teaches RMB lantern and backpack usage', () => {
  // 1. Backpack includes crimson healing potion and yellow raincoat (both stored and worn states)
  const storedEntries = buildBackpackInventoryEntries({
    craftedPotions: createEmptyPotions(),
    healingPotions: 2,
    emptyFlasks: 1,
    ingredients: createEmptyIngredients(),
    hasWateringCan: false,
    hasBestiaryKit: false,
    hasRaincoat: true,
    wearingRaincoat: false,
  });
  const healEntry = storedEntries.find((e) => e.kind === 'healing_potion');
  assert.ok(healEntry);
  assert.equal(healEntry.count, 2);
  const coatStored = storedEntries.find((e) => e.kind === 'raincoat');
  assert.ok(coatStored);
  assert.ok(coatStored.name.includes('Vestir'));

  const wornEntries = buildBackpackInventoryEntries({
    craftedPotions: createEmptyPotions(),
    healingPotions: 0,
    emptyFlasks: 0,
    ingredients: createEmptyIngredients(),
    hasWateringCan: true,
    hasBestiaryKit: true,
    hasRaincoat: true,
    wearingRaincoat: true,
  });
  assert.equal(wornEntries.some((e) => e.kind === 'healing_potion'), false);
  assert.equal(
    wornEntries.some((e) => e.kind === 'raincoat'),
    false,
    'Equipped raincoat must be removed from backpack inventory slots while worn'
  );

  // 2. Coat rack pickup message omits [V] shortcut hint
  const coatPickup = interactRaincoatRack(false, false);
  assert.ok(!coatPickup.message.includes('[V]'));

  // 3. Tutorial step 10 teaches raincoat rack & backpack, step 11 omits flight/backpack tips, step 12 teaches RMB lantern, step 13 teaches door delivery
  const deliveries = createOrdersForDay(1, 1);
  const firstOrder = deliveries[0];
  const targetTown = TOWN_CENTER_BY_ID[firstOrder.townId];
  const step10 = getFirstDeliveryTutorialStep({
    completedDeliveriesCount: 0,
    deliveries,
    activeContractOrderId: firstOrder.id,
    hourFloat: 19.2,
    hasBestiaryKit: true,
    hasRaincoat: false,
    wearingRaincoat: false,
    ingredients: createEmptyIngredients(),
    craftedPotions: createEmptyPotions(),
    shelfPotions: createEmptyPotions(),
    packedBoxes: { ...createEmptyPackedBoxes(), [firstOrder.townId]: 1 },
    cauldronIngredients: [],
    packingBenchPotionId: null,
    equippedIngredientId: null,
    equippedPotionId: null,
    holdingEmptyFlask: false,
    isCarryingBox: true,
    isMounted: false,
  })!;
  assert.equal(step10.stepNumber, 10);
  assert.equal(step10.id, 'equip_raincoat');
  assert.ok(
    step10.instruction.includes('capa de chuva') &&
      step10.instruction.includes('cabideiro') &&
      step10.instruction.includes('Mochila')
  );

  const step11 = getFirstDeliveryTutorialStep({
    completedDeliveriesCount: 0,
    deliveries,
    activeContractOrderId: firstOrder.id,
    hourFloat: 19.2,
    hasBestiaryKit: true,
    hasRaincoat: true,
    wearingRaincoat: true,
    ingredients: createEmptyIngredients(),
    craftedPotions: createEmptyPotions(),
    shelfPotions: createEmptyPotions(),
    packedBoxes: { ...createEmptyPackedBoxes(), [firstOrder.townId]: 1 },
    cauldronIngredients: [],
    packingBenchPotionId: null,
    equippedIngredientId: null,
    equippedPotionId: null,
    holdingEmptyFlask: false,
    isCarryingBox: true,
    isMounted: false,
  })!;
  assert.equal(step11.stepNumber, 11);
  assert.equal(step11.id, 'mount_dragonfly');
  assert.ok(!step11.tip.includes('Espaço') && !step11.tip.includes('Ctrl') && !step11.tip.includes('Mochila'));

  const step12 = getFirstDeliveryTutorialStep({
    completedDeliveriesCount: 0,
    deliveries,
    activeContractOrderId: firstOrder.id,
    hourFloat: 19.2,
    hasBestiaryKit: true,
    hasRaincoat: true,
    wearingRaincoat: true,
    ingredients: createEmptyIngredients(),
    craftedPotions: createEmptyPotions(),
    shelfPotions: createEmptyPotions(),
    packedBoxes: { ...createEmptyPackedBoxes(), [firstOrder.townId]: 1 },
    cauldronIngredients: [],
    packingBenchPotionId: null,
    equippedIngredientId: null,
    equippedPotionId: null,
    holdingEmptyFlask: false,
    isCarryingBox: true,
    isMounted: true,
    playerX: 0,
    playerZ: 0,
  })!;
  assert.equal(step12.stepNumber, 12);
  assert.equal(step12.id, 'fly_to_town');
  assert.ok(
    step12.tip.includes('Botão Direito') &&
      step12.tip.includes('1º clique') &&
      step12.tip.includes('2º clique') &&
      step12.tip.includes('3º clique') &&
      !step12.tip.includes('[F]')
  );
  const step12TouchTip = adaptControlPromptText(step12.tip, 'touch');
  assert.ok(
    step12TouchTip.includes('Botão Lampião') &&
      step12TouchTip.includes('1º toque:') &&
      step12TouchTip.includes('2º toque:') &&
      step12TouchTip.includes('3º toque:') &&
      step12TouchTip.includes('\n')
  );

  const step13 = getFirstDeliveryTutorialStep({
    completedDeliveriesCount: 0,
    deliveries,
    activeContractOrderId: firstOrder.id,
    hourFloat: 19.2,
    hasBestiaryKit: true,
    hasRaincoat: true,
    wearingRaincoat: true,
    ingredients: createEmptyIngredients(),
    craftedPotions: createEmptyPotions(),
    shelfPotions: createEmptyPotions(),
    packedBoxes: { ...createEmptyPackedBoxes(), [firstOrder.townId]: 1 },
    cauldronIngredients: [],
    packingBenchPotionId: null,
    equippedIngredientId: null,
    equippedPotionId: null,
    holdingEmptyFlask: false,
    isCarryingBox: true,
    isMounted: true,
    playerX: targetTown.x,
    playerZ: targetTown.z,
  })!;
  assert.equal(step13.stepNumber, 13);
  assert.equal(step13.id, 'deliver_order');
});

test('Polaroid camera detects towns and residents into Cidades and Moradores Bestiary categories cleanly', () => {
  // 1. All 3 towns and all 15 residents (6 shopkeepers + 9 delivery recipients) are mapped in Bestiary
  assert.equal(Object.keys(TOWN_BESTIARY_ID_BY_TOWN).length, 3);
  assert.equal(Object.keys(SHOPKEEPER_BESTIARY_ID_BY_SHOP).length, 6);
  assert.equal(Object.keys(RECIPIENT_BESTIARY_ID_BY_NAME).length, 9);

  for (const id of [
    ...Object.values(TOWN_BESTIARY_ID_BY_TOWN),
    ...Object.values(SHOPKEEPER_BESTIARY_ID_BY_SHOP),
    ...Object.values(RECIPIENT_BESTIARY_ID_BY_NAME),
  ]) {
    const entry = BESTIARY_ENTRY_BY_ID[id];
    assert.ok(entry, `Missing Bestiary entry ${id}`);
    assert.ok(entry.kind === 'town' || entry.kind === 'resident');
    assert.ok(entry.lockedHint && entry.lockedHint.length > 0);
  }

  // 2. Framing a resident closely at shop counter selects ONLY that resident (does not overwrite town photo)
  const residentAndTownCandidates = [
    { id: 'res_bolota' as const, x: -4.2, y: 1.05, z: 3.7, radius: 0.9, priorityWeight: 1.3, maxDistanceOverride: 20 },
    { id: 'town_mushroom_skylight' as const, x: -7.5, y: 2.6, z: 7.5, radius: 4.4, priorityWeight: 1.05, maxDistanceOverride: 58 },
    { id: 'town_mushroom_skylight' as const, x: 0, y: 2.1, z: 0, radius: 4.5, priorityWeight: 1.05, maxDistanceOverride: 58 },
  ];
  const residentShot = evaluateCameraShotTargets(
    { x: -4.2, y: 1.7, z: 0.4 },
    { x: 0, y: -0.1, z: 1 },
    70,
    1.0,
    residentAndTownCandidates
  );
  const residentCaptured = selectBestiaryCaptureTargets(residentShot);
  assert.deepEqual(residentCaptured, ['res_bolota']);

  // 3. Framing the town entrance sign / skyline from outside (both 24m and 18m away) captures the town even with residents in plaza
  const entranceAndPlazaCandidates = [
    { id: 'town_mushroom_skylight' as const, x: -2.9, y: 1.8, z: -11.8, radius: 2.8, priorityWeight: 1.05, maxDistanceOverride: 58 },
    { id: 'town_mushroom_skylight' as const, x: 0, y: 2.1, z: 0, radius: 4.5, priorityWeight: 1.05, maxDistanceOverride: 58 },
    { id: 'res_elara' as const, x: 0, y: 1.05, z: -0.65, radius: 0.9, priorityWeight: 1.3, maxDistanceOverride: 20 },
  ];
  const townShot = evaluateCameraShotTargets(
    { x: -2.9, y: 2.0, z: -24.0 },
    { x: 0, y: 0, z: 1 },
    70,
    1.0,
    entranceAndPlazaCandidates
  );
  const townCaptured = selectBestiaryCaptureTargets(townShot);
  assert.deepEqual(townCaptured, ['town_mushroom_skylight']);

  const closerTownShot = evaluateCameraShotTargets(
    { x: -2.9, y: 2.0, z: -18.0 },
    { x: 0, y: 0, z: 1 },
    70,
    1.0,
    entranceAndPlazaCandidates
  );
  assert.deepEqual(selectBestiaryCaptureTargets(closerTownShot), ['town_mushroom_skylight']);

  const townReg = registerBestiaryPhotoSubjects([], townCaptured);
  assert.deepEqual(townReg.newlyDiscoveredIds, ['town_mushroom_skylight']);
  assert.equal(townReg.alertMessage, 'Foto adicionada ao Bestiário');

  // 4. Save serialization retains all 40 Bestiary entry IDs (including towns & residents) without capping at 32
  const all40Ids = BESTIARY_ENTRIES.map((e) => e.id);
  const savedAll = sanitizeSerializableProgress({
    day: 4,
    bestiary: {
      unlocked: true,
      discoveredIds: all40Ids,
      lastPage: getBestiarySpreadForEntry('res_asa_verde'),
    },
  });
  assert.ok(savedAll);
  assert.equal(savedAll.bestiary?.discoveredIds.length, 40);
  assert.equal(savedAll.bestiary?.lastPage, 40);

  // 5. Locked spread labels distinguish Cidades and Moradores appropriately
  const spy = {
    texts: [] as string[],
    ctx: {
      imageSmoothingEnabled: true,
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      font: '',
      textAlign: 'left',
      letterSpacing: '0px',
      fillRect: () => {},
      strokeRect: () => {},
      clearRect: () => {},
      beginPath: () => {},
      moveTo: () => {},
      lineTo: () => {},
      stroke: () => {},
      save: () => {},
      restore: () => {},
      translate: () => {},
      rotate: () => {},
      scale: () => {},
      fillText: (txt: string) => spy.texts.push(txt),
      measureText: (txt: string) => ({ width: txt.length * 10 }),
      drawImage: () => {},
      createLinearGradient: () => ({ addColorStop: () => {} }),
    },
  };
  const fakeCanvas = {
    width: BESTIARY_PAGE_CANVAS_WIDTH,
    height: BESTIARY_PAGE_CANVAS_HEIGHT,
    getContext: () => spy.ctx,
  } as unknown as HTMLCanvasElement;

  drawBestiarySpreadPages(
    fakeCanvas,
    fakeCanvas,
    getBestiarySpreadForEntry('town_mirror_bridge'),
    [],
    {}
  );
  assert.ok(spy.texts.some((t) => t.includes('CIDADE DESCONHECIDA')));

  spy.texts = [];
  drawBestiarySpreadPages(
    fakeCanvas,
    fakeCanvas,
    getBestiarySpreadForEntry('res_bolota'),
    [],
    {}
  );
  assert.ok(spy.texts.some((t) => t.includes('MORADOR DESCONHECIDO')));
});

test('dynamic lightning and thunder trigger during heavy stormy weather even on foot', () => {
  let seed = 987654;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  let state = createInitialWeatherState();
  let thunderStrikesOnFoot = 0;
  let seenStormOnFoot = false;

  // Simulate multiple nights on foot until a heavy storm occurs
  for (let night = 0; night < 25; night++) {
    for (let i = 0; i < 600; i++) {
      const res = stepWeatherDirector(state, { isNight: true, isMounted: false }, 0.2, rng);
      if (state.kind === 'heavy_rain') {
        seenStormOnFoot = true;
      }
      thunderStrikesOnFoot += res.lightningEvents.length;
    }
    state = resetWeatherForNewDay(state, rng);
  }

  assert.equal(seenStormOnFoot, true, 'Expected heavy rainstorms on foot across nights');
  assert.ok(
    thunderStrikesOnFoot > 0,
    'Expected dynamic lightning & thunder events during heavy storms on foot'
  );
});

test('Elixir Térmico cauldron recipe grants temporary cold immunity against forest rain chill', () => {
  // Any order of oleo_luminoso + folha_cinza + flor_orvalho brews Elixir Térmico
  const brewA = evaluateCauldronMix(['oleo_luminoso', 'folha_cinza', 'flor_orvalho']);
  assert.equal(brewA.state, 'ready');
  assert.equal(brewA.craftResult?.recipeId, 'elixir_termico');
  assert.equal(brewA.craftResult?.warmElixirGain, 1);

  const brewB = evaluateCauldronMix(['flor_orvalho', 'oleo_luminoso', 'folha_cinza']);
  assert.equal(brewB.state, 'ready');
  assert.equal(brewB.craftResult?.recipeId, 'elixir_termico');
  assert.equal(brewB.craftResult?.warmElixirGain, 1);

  // Poster entry displays 3 ingredients when unlocked
  const entries = getRecipePosterEntries(
    new Set<IngredientId>(['oleo_luminoso', 'folha_cinza', 'flor_orvalho']),
    new Set<RecipeId>(['elixir_termico'])
  );
  const thermalRow = entries.find((e) => e.id === 'elixir_termico')!;
  assert.equal(thermalRow.ingADiscovered, true);
  assert.equal(thermalRow.ingBDiscovered, true);
  assert.equal(thermalRow.ingCDiscovered, true);
  assert.equal(thermalRow.recipeDiscovered, true);
  assert.equal(thermalRow.label, 'TERMICO [J]');

  // Cold immunity stops rain exposure accumulation and gently warms existing dampness
  const cold = createInitialColdExposureState();
  cold.exposure = 40;
  for (let i = 0; i < 40; i++) {
    const step = stepRainColdExposure(
      cold,
      { rainIntensity: 1.0, isInsideCabin: false, wearingRaincoat: false, coldImmune: true },
      0.2
    );
    assert.equal(step.justCrossedThreshold, false);
    assert.ok(step.ratePerSec <= 0);
  }
  assert.equal(cold.pendingCold, false);
  assert.ok(cold.exposure < 20, 'Cold exposure should decay instead of building while immune');

  // Touch prompt strips [J] cleanly
  assert.equal(
    adaptControlPromptText('Tome Elixir Térmico [J] na tempestade.', 'touch'),
    'Tome Elixir Térmico na tempestade.'
  );
});

test('3D order board shows dynamic slips matching available orders at night and hides all during daytime', () => {
  const orders = createOrdersForDay(1, 1);
  assert.equal(orders.length, 3);

  // Daytime: board is empty (0 clickable leaves)
  const daySlots = getOrderBoardVisibleSlots(orders, false);
  assert.deepEqual(daySlots, [null, null, null]);

  // Dusk/Night: all 3 undelivered orders appear as pinned leaves
  const nightAll = getOrderBoardVisibleSlots(orders, true);
  assert.equal(nightAll.filter(Boolean).length, 3);
  assert.equal(nightAll[0]?.id, orders[0].id);
  assert.equal(nightAll[1]?.id, orders[1].id);
  assert.equal(nightAll[2]?.id, orders[2].id);

  // Delivering order #1 removes its leaf from the board, leaving 2 leaves
  orders[0].delivered = true;
  const nightTwo = getOrderBoardVisibleSlots(orders, true);
  assert.equal(nightTwo[0], null);
  assert.equal(nightTwo[1]?.id, orders[1].id);
  assert.equal(nightTwo[2]?.id, orders[2].id);
  assert.equal(nightTwo.filter(Boolean).length, 2);

  // Delivering remaining orders empties the board completely
  orders[1].delivered = true;
  orders[2].delivered = true;
  const nightEmpty = getOrderBoardVisibleSlots(orders, true);
  assert.deepEqual(nightEmpty, [null, null, null]);
});

test('forest campfires sit in safe clearings, relocate every night, and restore cold immunity when approached', () => {
  assert.ok(FOREST_CAMPFIRE_SPOTS.length >= 12);
  for (let i = 0; i < FOREST_CAMPFIRE_SPOTS.length; i++) {
    const s = FOREST_CAMPFIRE_SPOTS[i];
    assert.ok(Math.hypot(s.x - CABIN_CENTER.x, s.z - CABIN_CENTER.z) >= 22);
    assert.ok(Math.hypot(s.x - PIER_CENTER.x, s.z - PIER_CENTER.z) >= 18);
    assert.ok(Math.hypot(s.x - TOWN_A.x, s.z - TOWN_A.z) >= 28);
    assert.ok(Math.hypot(s.x - TOWN_B.x, s.z - TOWN_B.z) >= 28);
    assert.ok(Math.hypot(s.x - TOWN_C.x, s.z - TOWN_C.z) >= 28);
    assert.ok(distanceToAnyRoad(s.x, s.z) >= 7.0, `${s.id} too close to road`);
    for (const b of NARROW_BRIDGES) {
      assert.ok(Math.hypot(s.x - b.x, s.z - b.z) >= 22, `${s.id} too close to bridge ${b.id}`);
    }
    for (const cz of CANOPY_LANDING_ZONES) {
      assert.ok(Math.hypot(s.x - cz.x, s.z - cz.z) >= 16, `${s.id} too close to canopy ${cz.id}`);
    }
    const water = getWaterProximity(s.x, s.z);
    assert.equal(water.insideWater, false, `${s.id} inside water`);
    assert.ok(water.edgeDist >= 3.5, `${s.id} too close to water`);

    for (let j = i + 1; j < FOREST_CAMPFIRE_SPOTS.length; j++) {
      const other = FOREST_CAMPFIRE_SPOTS[j];
      assert.ok(
        Math.hypot(s.x - other.x, s.z - other.z) >= 22,
        `${s.id} and ${other.id} should be well spaced`
      );
    }
  }

  // Nightly selection always returns 3 distinct sectors (west, east, north) and moves all 3 each night
  let prev = pickCampfireIndicesForNight(undefined, () => 0.25);
  assert.equal(prev.length, CAMPFIRE_COUNT);
  assert.equal(new Set(prev.map((idx) => FOREST_CAMPFIRE_SPOTS[idx].sector)).size, 3);

  for (let night = 0; night < 10; night++) {
    const next = pickCampfireIndicesForNight(prev, () => ((night * 37) % 100) / 100);
    assert.equal(next.length, CAMPFIRE_COUNT);
    assert.equal(new Set(next.map((idx) => FOREST_CAMPFIRE_SPOTS[idx].sector)).size, 3);
    for (let k = 0; k < CAMPFIRE_COUNT; k++) {
      assert.notEqual(next[k], prev[k], `Campfire ${k} must relocate to a different spot each night`);
    }
    prev = next;
  }

  // Normalization recovers invalid payloads
  assert.equal(normalizeCampfireIndices([0, 0, 1]).length, CAMPFIRE_COUNT);
  assert.deepEqual(normalizeCampfireIndices([1, 7, 13]), [1, 7, 13]);

  // Approaching a campfire dries rain soak, eases exposure, and restores cold immunity up to cap
  const cold = createInitialColdExposureState();
  cold.exposure = 55;
  let immunity = 0;
  let soaked = 0.85;
  for (let tick = 0; tick < 20; tick++) {
    const res = stepCampfireProximityWarmth({
      distToNearest: CAMPFIRE_WARMTH_RADIUS - 1.2,
      currentImmunity: immunity,
      coldState: cold,
      soakedIntensity: soaked,
      dt: 0.2,
    });
    assert.equal(res.inWarmthZone, true);
    immunity = res.nextImmunity;
    soaked = res.nextSoaked;
  }
  assert.ok(cold.exposure < 1, 'Standing near campfire should clear chill exposure');
  assert.ok(soaked < 0.05, 'Standing near campfire should dry rain soak');
  assert.equal(immunity, CAMPFIRE_PROXIMITY_IMMUNITY_CAP);

  // Far away from any campfire grants no warmth
  const coldFar = createInitialColdExposureState();
  coldFar.exposure = 30;
  const farRes = stepCampfireProximityWarmth({
    distToNearest: CAMPFIRE_WARMTH_RADIUS + 3,
    currentImmunity: 12,
    coldState: coldFar,
    soakedIntensity: 0.5,
    dt: 0.2,
  });
  assert.equal(farRes.inWarmthZone, false);
  assert.equal(farRes.nextImmunity, 12);
  assert.equal(coldFar.exposure, 30);

  // Longer elixir immunity is not clamped downward by campfire proximity
  const elixirRes = stepCampfireProximityWarmth({
    distToNearest: 1.5,
    currentImmunity: 110,
    coldState: cold,
    soakedIntensity: 0,
    dt: 0.2,
  });
  assert.equal(elixirRes.nextImmunity, 110);
});

test('expanded 3 towns span 16 blocks, 18 distributed house spots, solid colliders, and walkable enclosed shop interiors', () => {
  assert.equal(TOWN_HALF_EXTENT, 31);
  assert.equal(TOWN_BLOCK_SLOTS.length, 16);

  // Every town has 6 distributed house spots inside distinct outer/mid neighborhood blocks
  for (const townId of TOWN_IDS) {
    const spots = TOWN_DELIVERY_SPOTS[townId];
    assert.equal(spots.length, 6, `${townId} should have 6 delivery house spots`);
    const seenIds = new Set(spots.map((s) => s.spotId));
    assert.equal(seenIds.size, 6);
    const center = TOWN_CENTER_BY_ID[townId];
    for (const spot of spots) {
      assert.ok(Math.abs(spot.porchX) <= TOWN_HALF_EXTENT && Math.abs(spot.porchZ) <= TOWN_HALF_EXTENT);
      assert.equal(getDeliverySpotById(townId, spot.spotId).houseLabel, spot.houseLabel);
      assert.equal(detectFootstepSurface(center.x + spot.standX, center.z + spot.standZ), 'stone');
    }
  }

  // Mirror Bridge canal bridges register wooden footstep surface
  for (const bz of MIRROR_BRIDGE_Z_CENTERS) {
    assert.equal(isPointOnMirrorCityBridge(TOWN_B.x, TOWN_B.z + bz), true);
    assert.equal(detectFootstepSurface(TOWN_B.x, TOWN_B.z + bz), 'wood');
  }

  // All 6 enclosed shops have walkable interior floors, wooden footsteps, open doorways, and solid counters/walls
  const colliders = createStaticColliders();
  const shopIds = Object.keys(SHOP_INTERIOR_LAYOUTS) as Array<keyof typeof SHOP_INTERIOR_LAYOUTS>;
  assert.equal(shopIds.length, 6);

  for (const shopId of shopIds) {
    const layout = SHOP_INTERIOR_LAYOUTS[shopId];
    const center = TOWN_CENTER_BY_ID[layout.townId];
    const doorWorldX = center.x + layout.doorX;
    const doorWorldZ = center.z + layout.doorZ;
    const interiorWorldX = center.x + layout.keeperX;
    const interiorWorldZ = center.z + layout.counterZ - 1.4;

    assert.equal(isPointInsideShopInterior(interiorWorldX, interiorWorldZ)?.shopId, shopId);
    assert.equal(detectFootstepSurface(interiorWorldX, interiorWorldZ), 'wood');

    // Walk smoothly from outside avenue through open shop doorway onto wooden shop floor
    const walker: PlayerBodyState = {
      x: doorWorldX,
      y: floorHeightAt(doorWorldX, doorWorldZ - 2.6),
      z: doorWorldZ - 2.6,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: Math.PI, // facing +Z into shop entrance
      pitch: 0,
      grounded: true,
      coyoteTimer: 0.1,
      jumpBufferTimer: 0,
      walkDistance: 0,
      isMounted: false,
    };
    for (let step = 0; step < 30; step++) {
      stepPlayerMovement(
        walker,
        { forward: 1, strafe: 0, sprint: false, jumpJustPressed: false, jumpHeld: false, ascend: 0 },
        0.04,
        colliders,
        100
      );
    }
    assert.ok(
      walker.z > doorWorldZ + 1.2,
      `Player should walk smoothly inside ${shopId} doorway (z=${walker.z.toFixed(2)}, door=${doorWorldZ.toFixed(2)})`
    );
    assert.equal(isPointInsideShopInterior(walker.x, walker.z)?.shopId, shopId);

    // Continuing straight hits the solid shop counter and stops before crossing keeperZ
    for (let step = 0; step < 35; step++) {
      stepPlayerMovement(
        walker,
        { forward: 1, strafe: 0, sprint: false, jumpJustPressed: false, jumpHeld: false, ascend: 0 },
        0.04,
        colliders,
        100
      );
    }
    assert.ok(
      walker.z < center.z + layout.counterZ,
      `Solid shop counter in ${shopId} must block walking onto keeper`
    );

    // Side wall collider blocks clipping out through the side of the enclosed shop
    const clearSideWallZ = center.z + layout.centerZ + 0.8;
    const sideWallTest = resolveHorizontalCollision(
      center.x + layout.interiorMaxX + 0.05,
      walker.y,
      clearSideWallZ,
      PLAYER_RADIUS,
      colliders
    );
    assert.ok(sideWallTest.x < center.x + layout.interiorMaxX);

    // Strafing into the side wall keeps the player strictly inside the enclosed shop
    for (let step = 0; step < 30; step++) {
      stepPlayerMovement(
        walker,
        { forward: 0, strafe: 1, sprint: false, jumpJustPressed: false, jumpHeld: false, ascend: 0 },
        0.04,
        colliders,
        100
      );
    }
    assert.ok(
      walker.x >= center.x + layout.interiorMinX && walker.x <= center.x + layout.interiorMaxX,
      `Player strafing inside ${shopId} must stay inside side walls (x=${walker.x.toFixed(2)})`
    );
  }
});

test('dragonfly dual cargo upgrade enables 2 simultaneous contracts, wooden rear rack slot swapping, continuous orders, and independent 3-town draw', () => {
  let upgrades = createInitialUpgrades();
  let consumables = createInitialConsumables();
  assert.equal(upgrades.dragonflyDualCargo, false);
  assert.equal(getMaxActiveParcels(upgrades), 1);

  // Create two orders deliberately targeting the SAME town at different houses to verify no collision
  const sameTownOrder1 = generateRandomDeliveryOrder(10, () => 0.05, 'mushroom_skylight');
  const sameTownOrder2 = generateRandomDeliveryOrder(11, () => 0.85, 'mushroom_skylight');
  assert.equal(sameTownOrder1.townId, 'mushroom_skylight');
  assert.equal(sameTownOrder2.townId, 'mushroom_skylight');
  assert.notEqual(sameTownOrder1.houseId, sameTownOrder2.houseId);

  const otherTownOrder = generateRandomDeliveryOrder(12, () => 0.4, 'mirror_bridge');
  let deliveries = [sameTownOrder1, sameTownOrder2, otherTownOrder];

  // Without upgrade, only 1 contract can be active
  let sel1 = selectOrderContracts(sameTownOrder1.id, [], deliveries, [], null, true, getMaxActiveParcels(upgrades));
  assert.equal(sel1.ok, true);
  assert.deepEqual(sel1.activeContractOrderIds, [sameTownOrder1.id]);

  const blockedSecond = selectOrderContracts(
    sameTownOrder2.id,
    sel1.activeContractOrderIds,
    deliveries,
    [],
    null,
    true,
    getMaxActiveParcels(upgrades)
  );
  assert.equal(blockedSecond.ok, false);

  // Purchase Traseira de Madeira na Libélula (Nível 1) at dragonfly_workshop (100 coins)
  const shopBuy = purchaseShopOffer('dragonfly_workshop', 'dragonfly_dual_cargo', 100, upgrades, consumables);
  assert.equal(shopBuy.ok, true);
  assert.equal(shopBuy.barkCoins, 0);
  upgrades = shopBuy.upgrades;
  consumables = shopBuy.consumables;
  assert.equal(upgrades.dragonflyCargoLevel, 1);
  assert.equal(upgrades.dragonflyDualCargo, true);
  assert.equal(getMaxActiveParcels(upgrades), 2);

  // Duplicate purchase is blocked once installed
  const shopDup = purchaseShopOffer('dragonfly_workshop', 'dragonfly_dual_cargo', 100, upgrades, consumables);
  assert.equal(shopDup.ok, false);

  // Now player can accept BOTH contracts simultaneously (even in the same town!)
  const sel2 = selectOrderContracts(
    sameTownOrder2.id,
    sel1.activeContractOrderIds,
    deliveries,
    [],
    null,
    true,
    getMaxActiveParcels(upgrades)
  );
  assert.equal(sel2.ok, true);
  assert.deepEqual(sel2.activeContractOrderIds, [sameTownOrder1.id, sameTownOrder2.id]);

  // Pack 1st order -> hand slot; pack 2nd order (2x potions at rng=0.85) -> rear wooden rack slot ('rack')
  assert.equal(getOrderRequiredCount(sameTownOrder1), 1);
  assert.equal(getOrderRequiredCount(sameTownOrder2), 2);
  let craftedPotions = { ...createEmptyPotions(), elixir_orvalho: 3 };
  const pack1 = packOrderIntoCarriedParcels(
    sameTownOrder1,
    craftedPotions,
    [],
    sel2.activeContractOrderIds,
    getMaxActiveParcels(upgrades),
    false
  );
  assert.equal(pack1.ok, true);
  assert.equal(pack1.packedSlot, 'hand');
  assert.equal(pack1.carriedParcels.length, 1);
  assert.equal(pack1.carriedParcels[0].potionCount, 1);
  craftedPotions = pack1.craftedPotions;

  const pack2 = packOrderIntoCarriedParcels(
    sameTownOrder2,
    craftedPotions,
    pack1.carriedParcels,
    sel2.activeContractOrderIds,
    getMaxActiveParcels(upgrades),
    true
  );
  assert.equal(pack2.ok, true);
  assert.equal(pack2.packedSlot, 'rack');
  assert.equal(pack2.carriedParcels.length, 2);
  assert.equal(pack2.carriedParcels[0].orderId, sameTownOrder1.id);
  assert.equal(pack2.carriedParcels[0].slot, 'hand');
  assert.equal(pack2.carriedParcels[1].orderId, sameTownOrder2.id);
  assert.equal(pack2.carriedParcels[1].slot, 'rack');
  assert.equal(pack2.carriedParcels[1].potionCount, 2);
  assert.equal(pack2.carriedParcels[1].reinforced, true);

  // Swap hand <-> rear wooden rack parcels ([5])
  const swapped = swapCarriedParcelSlots(pack2.carriedParcels);
  assert.equal(swapped.ok, true);
  assert.equal(swapped.parcels.find((p) => p.orderId === sameTownOrder2.id)?.slot, 'hand');
  assert.equal(swapped.parcels.find((p) => p.orderId === sameTownOrder1.id)?.slot, 'rack');

  // Abandoning one active order refunds only that order's sealed box and preserves the other contract
  const partialAbandon = abandonOrderContract(
    sameTownOrder1.id,
    sel2.activeContractOrderIds,
    deliveries,
    createEmptyPotions(),
    swapped.parcels,
    null
  );
  assert.equal(partialAbandon.ok, true);
  assert.equal(partialAbandon.refundedPotion, true);
  assert.deepEqual(partialAbandon.activeContractOrderIds, [sameTownOrder2.id]);
  assert.equal(partialAbandon.carriedParcels.length, 1);
  assert.equal(partialAbandon.carriedParcels[0].slot, 'hand');

  // Re-accept and complete delivery, then verify immediate continuous order replenishment
  const rep = replenishDeliveredOrderSlot(deliveries, sameTownOrder2.id, 13, () => 0.12);
  assert.equal(rep.deliveries.length, 3);
  assert.equal(rep.newOrder.orderNumber, 13);
  assert.equal(rep.newOrder.delivered, false);
  assert.ok(rep.deliveries.some((d) => d.id === sameTownOrder1.id));
  assert.ok(!rep.deliveries.some((d) => d.id === sameTownOrder2.id));

  // Independent 3-town draw can select all 3 towns and also repeat the same town independently
  let s = 77;
  const rng = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const drawnTowns = new Set<string>();
  let consecutiveSame = false;
  let prevTown: string | null = null;
  for (let i = 0; i < 40; i++) {
    const t = pickIndependentRandomTownId(rng);
    drawnTowns.add(t);
    if (t === prevTown) consecutiveSame = true;
    prevTown = t;
  }
  assert.equal(drawnTowns.size, 3);
  assert.equal(consecutiveSame, true, 'Independent random draw should allow consecutive deliveries to same town');

  const nightBatch = createIndependentOrdersForNight(3, 20, rng);
  assert.equal(nightBatch.length, 3);
  assert.deepEqual(
    nightBatch.map((o) => o.orderNumber),
    [20, 21, 22]
  );

  // Sleeping preserves up to 2 active contracts across day transition
  const rollover = createOrdersPreservingActiveContracts(
    3,
    12,
    deliveries,
    [sameTownOrder1.id, otherTownOrder.id],
    rng
  );
  assert.deepEqual(rollover.activeContractOrderIds, [sameTownOrder1.id, otherTownOrder.id]);
  assert.equal(rollover.deliveries.length, 3);

  // Save & Firestore serialization preserve new multi-parcel & dual-cargo fields cleanly within <= 40 snapshot keys
  const progress = sanitizeSerializableProgress({
    day: 4,
    hourFloat: 20.5,
    score: 400,
    bestScore: 500,
    barkCoins: 90,
    upgrades,
    activeContractOrderIds: [sameTownOrder1.id, otherTownOrder.id],
    carriedParcels: pack2.carriedParcels,
    nextOrderSequence: 14,
    deliveries,
  });
  assert.ok(progress);
  assert.equal(progress.upgrades.dragonflyDualCargo, true);
  assert.deepEqual(progress.activeContractOrderIds, [sameTownOrder1.id, otherTownOrder.id]);
  assert.equal(progress.carriedParcels?.length, 2);
  assert.equal(progress.carriedParcels?.[1].slot, 'rack');
  assert.equal(progress.nextOrderSequence, 14);
  assert.ok(progress.deliveries.every((d) => Boolean(d.houseId) && Boolean(d.houseLabel)));

  const payload = buildFirestoreSavePayload('u-test', progress);
  assert.ok(Object.keys(payload.snapshot).length <= 40);
});

test('forest map keeps player marker constant when mounted and toggles green dragonfly marker by mount state', () => {
  const unmounted = computeForestMapActorMarkers({
    playerX: 0,
    playerZ: 0,
    playerYaw: Math.PI,
    dragonflyX: -85,
    dragonflyZ: 140,
    dragonflyYaw: Math.PI,
    isMounted: false,
    isRidingDragonfly: false,
  });
  assert.equal(unmounted.player.variant, 'arrow');
  assert.equal(unmounted.player.colorHex, '#38bdf8');
  assert.ok(unmounted.dragonfly !== null);
  assert.equal(unmounted.dragonfly.colorHex, '#22c55e');
  assert.equal(unmounted.dragonfly.angleDeg, 0);

  const mounted = computeForestMapActorMarkers({
    playerX: -85,
    playerZ: 140,
    playerYaw: 0,
    dragonflyX: -85,
    dragonflyZ: 140,
    dragonflyYaw: Math.PI,
    isMounted: true,
    isRidingDragonfly: true,
  });
  assert.equal(mounted.player.variant, unmounted.player.variant);
  assert.equal(mounted.player.colorHex, unmounted.player.colorHex);
  assert.equal(mounted.dragonfly, null);
});

test('dragonfly plush squish animation compresses vertically, widens horizontally, flutters wings, and returns smoothly to neutral', () => {
  const plush = createDragonflyPlushSquishState();
  const neutral = evaluateDragonflyPlushPose(plush);
  assert.equal(neutral.scaleX, 1);
  assert.equal(neutral.scaleY, 1);
  assert.equal(neutral.scaleZ, 1);
  assert.equal(neutral.wingFlutter, 0);

  triggerDragonflyPlushSquish(plush);
  assert.equal(plush.squeezeCount, 1);
  assert.equal(plush.squishTimer, PLUSH_SQUISH_DURATION);

  // Advance ~0.08s into peak elastic compression (t ~ 0.17)
  stepDragonflyPlushSquish(plush, 0.08);
  const peakSquish = evaluateDragonflyPlushPose(plush);
  assert.ok(peakSquish.scaleY < 0.85, `Expected vertical squash < 0.85, got ${peakSquish.scaleY}`);
  assert.ok(peakSquish.scaleX > 1.1, `Expected horizontal bulge > 1.1, got ${peakSquish.scaleX}`);
  assert.ok(peakSquish.scaleZ > 1.1, `Expected depth bulge > 1.1, got ${peakSquish.scaleZ}`);
  assert.ok(Math.abs(peakSquish.wingFlutter) > 0.05, 'Expected wing wiggle during squish');

  // Step through remaining duration in realistic dt chunks until settled
  for (let i = 0; i < 12; i++) {
    stepDragonflyPlushSquish(plush, 0.05);
  }
  assert.equal(plush.squishTimer, 0);
  const settled = evaluateDragonflyPlushPose(plush);
  assert.equal(settled.scaleX, 1);
  assert.equal(settled.scaleY, 1);
  assert.equal(settled.scaleZ, 1);
  assert.equal(settled.wingFlutter, 0);
});

test('dragonfly plush squeeze audio parameters stay soft/muffled and vary pitch naturally across squeezes', () => {
  const s1 = computePlushSqueezeAudioParams(1, 0.1);
  const s2 = computePlushSqueezeAudioParams(2, 0.85);
  const s3 = computePlushSqueezeAudioParams(3, 0.45);

  assert.notEqual(s1.squeakPeakHz, s2.squeakPeakHz);
  assert.notEqual(s2.squeakPeakHz, s3.squeakPeakHz);
  assert.ok(s1.squeakStartHz >= 420 && s1.squeakPeakHz <= 960);
  assert.ok(s2.squeakStartHz >= 420 && s2.squeakPeakHz <= 960);
  assert.ok(s1.reboundHz < s1.squeakStartHz);
  assert.ok(s1.durationSec > 0.15 && s1.durationSec < 0.4);
});

test('numbered delivery houses 1..6 are walkable inside, keep active recipients pinned indoors, and transition ambient townsfolk safely', () => {
  const colliders: ReturnType<typeof createStaticColliders> = [];
  for (const townId of TOWN_IDS) {
    addTownStaticColliders(colliders, townId);
    const spots = TOWN_DELIVERY_SPOTS[townId];
    assert.deepEqual(
      spots.map((s) => s.houseNumber),
      [1, 2, 3, 4, 5, 6]
    );
    const center = TOWN_CENTER_BY_ID[townId];
    for (const spot of spots) {
      const layout = getDeliveryHouseLayout(spot);
      const interiorX = center.x + (layout.roomMinX + layout.roomMaxX) * 0.5;
      const interiorZ = center.z + (layout.roomMinZ + layout.roomMaxZ) * 0.5;
      assert.equal(isPointInsideDeliveryHouseInterior(interiorX, interiorZ)?.spot.spotId, spot.spotId);

      // Verify open doorway lets player walk cleanly inside without hitting wall colliders
      const stepOutside = 1.6;
      const dirX = layout.facing === 'east' ? 1 : layout.facing === 'west' ? -1 : 0;
      const dirZ = layout.facing === 'south' ? -1 : 0;
      const startX = center.x + layout.doorX + dirX * stepOutside;
      const startZ = center.z + layout.doorZ + dirZ * stepOutside;
      const resolved = resolveHorizontalCollision(
        startX - dirX * 2.4,
        0,
        startZ - dirZ * 2.4,
        PLAYER_RADIUS,
        colliders
      );
      assert.ok(
        isPointInsideDeliveryHouseInterior(resolved.x, resolved.z)?.spot.spotId === spot.spotId,
        `Doorway of ${spot.spotId} (${layout.facing}) should allow entry into numbered room`
      );
    }
  }

  // Recipient with pending order stays pinned inside; ambient townsfolk transitions from inside -> street -> home
  const spotA = TOWN_DELIVERY_SPOTS.mushroom_skylight[0];
  const centerA = TOWN_CENTER_BY_ID.mushroom_skylight;
  const recipientRes: TownResidentVisual = {
    id: `recipient_${spotA.spotId}`,
    role: 'recipient',
    townId: 'mushroom_skylight',
    spotId: spotA.spotId,
    houseNumber: spotA.houseNumber,
    name: spotA.recipientName,
    group: new THREE.Group(),
    baseY: 0,
    phase: 0,
    homeX: centerA.x + spotA.porchX,
    homeZ: centerA.z + spotA.porchZ,
    homeRotY: spotA.rotY,
    doorX: centerA.x + spotA.porchX,
    doorZ: centerA.z + spotA.porchZ,
    sidewalkX: centerA.x + spotA.standX,
    sidewalkZ: centerA.z + spotA.standZ,
    currentX: centerA.x + spotA.standX,
    currentZ: centerA.z + spotA.standZ,
    routineState: 'walking_street',
    stateTimer: 0,
    waypointIndex: 0,
    speed: 1.6,
    waypoints: [{ x: centerA.x, z: centerA.z }],
    pinnedInside: false,
  };
  const townfolkRes: TownResidentVisual = {
    id: 'townfolk_test_1',
    role: 'townsfolk',
    townId: 'mushroom_skylight',
    houseNumber: 7,
    name: 'Aldeão Teste',
    group: new THREE.Group(),
    baseY: 0,
    phase: 0.2,
    homeX: centerA.x - 20.8,
    homeZ: centerA.z - 24,
    homeRotY: Math.PI * 0.5,
    doorX: centerA.x - 20,
    doorZ: centerA.z - 24,
    sidewalkX: centerA.x - 17.8,
    sidewalkZ: centerA.z - 24,
    currentX: centerA.x - 20.8,
    currentZ: centerA.z - 24,
    routineState: 'inside_house',
    stateTimer: 0.05,
    waypointIndex: 0,
    speed: 2.0,
    waypoints: [{ x: centerA.x - 17.8, z: centerA.z }, { x: centerA.x, z: centerA.z }],
  };

  const pendingOrder = createOrdersForDay(1, 1)[0];
  syncTownVillagerOrders([recipientRes, townfolkRes], [pendingOrder]);
  assert.equal(recipientRes.pinnedInside, true);
  assert.equal(recipientRes.routineState, 'inside_house');

  // Step simulation: recipient stays locked inside home while townsfolk exits onto the street
  for (let i = 0; i < 35; i++) {
    updateTownVillagerRoutines([recipientRes, townfolkRes], 0.1, i * 0.1, centerA.x, centerA.z);
  }
  assert.equal(recipientRes.currentX, recipientRes.homeX);
  assert.equal(recipientRes.currentZ, recipientRes.homeZ);
  assert.equal(recipientRes.routineState, 'inside_house');
  assert.notEqual(townfolkRes.routineState, 'inside_house');
});

test('multi-potion orders scale box 1.34x, consume & refund exact bottle count, grant bonus coins, and persist cleanly in saveData', () => {
  assert.ok(getOrderBoxScaleFactor(1) === 1);
  assert.ok(getOrderBoxScaleFactor(2) > 1.3);

  const single = generateRandomDeliveryOrder(4, () => 0.1, 'willow_root');
  const double = generateRandomDeliveryOrder(4, () => 0.9, 'willow_root');
  assert.equal(getOrderRequiredCount(single), 1);
  assert.equal(getOrderRequiredCount(double), 2);
  assert.equal(getOrderHouseShortLabel(double), `Casa Nº ${double.houseNumber}`);

  // Packing requires 2 potions; fails with 1, succeeds with 2 into 1 CarriedParcel
  let inv = { ...createEmptyPotions(), essencia_cinzas: 1 };
  const failPack = packOrderIntoCarriedParcels(double, inv, [], [double.id], 1, false);
  assert.equal(failPack.ok, false);

  inv = { ...createEmptyPotions(), essencia_cinzas: 2 };
  const okPack = packOrderIntoCarriedParcels(double, inv, [], [double.id], 1, false);
  assert.equal(okPack.ok, true);
  assert.equal(okPack.craftedPotions.essencia_cinzas, 0);
  assert.equal(okPack.carriedParcels.length, 1);
  assert.equal(okPack.carriedParcels[0].potionCount, 2);

  // Abandoning refunds both loose potions
  const abandoned = abandonOrderContract(
    double.id,
    [double.id],
    [double],
    okPack.craftedPotions,
    okPack.carriedParcels,
    null
  );
  assert.equal(abandoned.ok, true);
  assert.equal(abandoned.refundedPotion, true);
  assert.equal(abandoned.craftedPotions.essencia_cinzas, 2);
  assert.equal(abandoned.carriedParcels.length, 0);

  // Delivery reward grants bonus coins & score for 2-potion boxes
  const upgrades = createInitialUpgrades();
  const rSingle = computeDeliveryReward(single, upgrades);
  const rDouble = computeDeliveryReward(double, upgrades);
  assert.ok(rDouble.coins > rSingle.coins);
  assert.ok(rDouble.score > rSingle.score);
  const dlg = getRecipientDialogue(double);
  assert.ok(dlg.greeting.includes(`Casa Nº ${double.houseNumber}`));
  assert.ok(dlg.greeting.includes('2x'));

  // saveData preserves multi-potion bench, requiredCount, houseNumber, and potionCount
  const saved = sanitizeSerializableProgress({
    day: 4,
    hourFloat: START_HOUR,
    score: 100,
    bestScore: 200,
    barkCoins: 50,
    upgrades,
    activeContractOrderIds: [double.id],
    carriedParcels: okPack.carriedParcels,
    packingBenchPotions: ['essencia_cinzas'],
    deliveries: [double],
  });
  assert.ok(saved);
  assert.deepEqual(saved.packingBenchPotions, ['essencia_cinzas']);
  assert.equal(saved.deliveries[0].requiredCount, 2);
  assert.equal(saved.deliveries[0].houseNumber, double.houseNumber);
  assert.equal(saved.carriedParcels?.[0].potionCount, 2);
});

test('WAKE_STAND_POS keeps player standing cleanly beside the bed without clipping the bed collider', () => {
  const colliders = createStaticColliders();
  const resolved = resolveHorizontalCollision(
    WAKE_STAND_POS.x,
    floorHeightAt(WAKE_STAND_POS.x, WAKE_STAND_POS.z),
    WAKE_STAND_POS.z,
    PLAYER_RADIUS,
    colliders
  );
  assert.ok(Math.abs(resolved.x - WAKE_STAND_POS.x) < 0.001);
  assert.ok(Math.abs(resolved.z - WAKE_STAND_POS.z) < 0.001);
});

test('language preference validates, persists across sessions via storage and saveData, and translates UI/Bestiary/Jumpscare to English', () => {
  assert.equal(isValidGameLanguage('pt-BR'), true);
  assert.equal(isValidGameLanguage('en'), true);
  assert.equal(isValidGameLanguage('es'), false);

  // Mock window.localStorage in Node test environment
  const mem = new Map<string, string>();
  const prevWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = {
    localStorage: {
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => mem.set(k, v),
    },
  };
  try {
    // First visit / clean storage defaults to English ('en')
    assert.equal(hasStoredLanguage(), false);
    assert.equal(loadStoredLanguage(), 'en');

    // Switching to Portuguese saves immediately and persists across subsequent reads/reloads
    saveStoredLanguage('pt-BR');
    assert.equal(hasStoredLanguage(), true);
    assert.equal(mem.get(LANGUAGE_STORAGE_KEY), 'pt-BR');
    assert.equal(loadStoredLanguage(), 'pt-BR');

    // Legacy/unspecified settings in saveData fall back to stored language
    const savedFallback = sanitizeSerializableProgress({
      day: 2,
      hourFloat: START_HOUR,
      score: 50,
      bestScore: 50,
    });
    assert.equal(savedFallback?.settings?.language, 'pt-BR');

    // Switching back to English updates stored language cleanly
    saveStoredLanguage('en');
    assert.equal(mem.get(LANGUAGE_STORAGE_KEY), 'en');
    assert.equal(loadStoredLanguage(), 'en');
  } finally {
    (globalThis as { window?: unknown }).window = prevWindow;
  }

  // Save data preserves settings.language
  const savedEn = sanitizeSerializableProgress({
    day: 2,
    hourFloat: START_HOUR,
    score: 50,
    bestScore: 50,
    settings: {
      graphicsPreset: 'ps1',
      fov: 75,
      mouseSensitivity: 1,
      cameraInvertY: false,
      viewBobbing: true,
      retroDither: true,
      inputMode: 'auto',
      language: 'en',
    },
  });
  assert.equal(savedEn?.settings?.language, 'en');

  // HUD line & tutorial & delivery status
  assert.equal(formatDayDeliveriesHudLine(1, 0, 'en'), 'Day 1 · 0 Orders Delivered');
  assert.equal(formatDayDeliveriesHudLine(1, 1, 'en'), 'Day 1 · 1 Order Delivered');
  assert.equal(formatDayDeliveriesHudLine(2, 3, 'pt-BR'), 'Dia 2 · 3 Pedidos Entregues');
  assert.equal(getStalkerPrimaryPhrase('en'), 'stay with me :(');
  assert.equal(getStalkerPrimaryPhrase('pt-BR'), 'fica comigo :(');
  const enPhrases = getStalkerJumpscarePhrases('en');
  assert.ok(enPhrases.includes('stay with me :('));
  assert.ok(enPhrases.includes("don't go :("));

  const firstOrder = createOrdersForDay(1, 1)[0];
  const tutStep3En = getFirstDeliveryTutorialStep(
    {
      hourFloat: 19.0,
      completedDeliveriesCount: 0,
      tutorialCompleted: false,
      hasBestiaryKit: true,
      activeContractOrderId: null,
      deliveries: [firstOrder],
      ingredients: createEmptyIngredients(),
      cauldronIngredients: [],
      craftedPotions: createEmptyPotions(),
      shelfPotions: createEmptyPotions(),
      packingBenchPotionId: null,
      equippedIngredientId: null,
      equippedPotionId: null,
      holdingEmptyFlask: false,
      packedBoxes: createEmptyPackedBoxes(),
      isCarryingBox: false,
      isMounted: false,
      playerX: 0,
      playerZ: 0,
    },
    'en'
  );
  assert.ok(tutStep3En?.instruction.includes('Order Board'));
  const hudStatusEn = getDeliveryHudStatus(
    {
      deliveries: [firstOrder],
      activeContractOrderId: firstOrder.id,
      packedBoxes: createEmptyPackedBoxes(),
      craftedPotions: createEmptyPotions(),
      ingredients: createEmptyIngredients(),
    },
    'en'
  );
  assert.ok(hudStatusEn.contractLine.includes('Order #'));

  // All 5 Bestiary categories and all 40 entries have distinct English translations
  const catRowsEn = getBestiaryCategoryIndexRows([], 'en');
  assert.equal(catRowsEn.length, 5);
  assert.equal(catRowsEn[0].category.title, 'Hostile Beings');
  for (const cat of BESTIARY_CATEGORIES) {
    const enCat = getBestiaryCategoryCopy(cat.id, 'en', cat);
    assert.notEqual(enCat.title, cat.title);
  }
  assert.equal(BESTIARY_ENTRIES.length, 40);
  for (const entry of BESTIARY_ENTRIES) {
    const enEntry = getBestiaryEntryCopy(entry.id, 'en', {
      name: entry.name,
      habitat: entry.habitat,
      lockedHint: entry.lockedHint,
      lore: entry.lore,
      survivalTitle: entry.survivalTitle,
      survivalTip: entry.survivalTip,
    });
    assert.ok(enEntry.name.length > 0);
    assert.ok(enEntry.lore.length > 0 && enEntry.lore !== entry.lore);
    assert.ok(enEntry.survivalTip.length > 0 && enEntry.survivalTip !== entry.survivalTip);
  }

  // All 12 badges translate cleanly
  assert.equal(VALID_BADGE_IDS.length, 12);
  for (const badge of BADGE_DEFINITIONS) {
    const enBadge = getBadgeCopy(badge.id, 'en', {
      title: badge.title,
      description: badge.description,
    });
    assert.notEqual(enBadge.title, badge.title);
    assert.notEqual(enBadge.description, badge.description);
    assert.equal(localizeBadgeProgressLabel('Concluído', 'en'), 'Completed');
  }

  // Shops & interactable gaze prompts
  for (const shop of Object.values(SHOP_CATALOG)) {
    const enShop = getShopCopy(shop.id, 'en', {
      shopName: shop.name,
      keeperName: shop.keeperName,
      greeting: shop.greeting,
    });
    assert.notEqual(enShop.shopName, shop.name);
    for (const offer of shop.offers) {
      const enOffer = getShopOfferCopy(offer.id, 'en', {
        name: offer.name,
        effectText: offer.effectText,
      });
      assert.ok(enOffer.name.length > 0);
      assert.notEqual(enOffer.effectText, offer.effectText);
    }
  }
  assert.equal(localizeShopStatusLabel('MÁXIMO', 'en'), 'MAX');
  assert.equal(localizeShopStatusLabel('Nível 2/3', 'en'), 'Level 2/3');

  const bedPromptEn = getLocalizedInteractablePrompt(
    { id: 'cabin_bed', kind: 'bed', label: 'Cama da Cabana', hint: '[E] Dormir', x: 0, y: 0, z: 0, radius: 1.5 },
    'en'
  );
  assert.equal(bedPromptEn.label, 'Cabin Bed');
});

test('cabin safe zone stops monster chase/pull immediately, drives monsters outward into the woods, and lets them fade cleanly', () => {
  // Perimeter checks around CABIN_CENTER
  assert.equal(isPointInCabinSafeZone(CABIN_CENTER.x, CABIN_CENTER.z), true);
  assert.equal(isPointInCabinSafeZone(CABIN_CENTER.x, CABIN_CENTER.z + 9.5), true); // porch & front yard
  assert.equal(isPointInCabinSafeZone(CABIN_CENTER.x - 10, CABIN_CENTER.z + 5), true); // garden beds
  assert.equal(isPointInCabinSafeZone(CABIN_CENTER.x + CABIN_SAFE_ZONE_RADIUS + 4, CABIN_CENTER.z), false);

  // Stalker actively chasing right behind player when player crosses into cabin safe zone
  const stalker = createMonsterSimState('safe-stalker', 'jumpscare_stalker', CABIN_CENTER.x + 3.5, CABIN_CENTER.z + 8);
  stalker.state = 'charging';
  const startDist = Math.hypot(stalker.x - CABIN_CENTER.x, stalker.z - CABIN_CENTER.z);

  const safeCtx = {
    x: CABIN_CENTER.x,
    z: CABIN_CENTER.z + 6,
    forwardX: 0,
    forwardZ: -1,
    speed: 3,
    lookDelta: 0,
    lanternState: 'strong' as const,
    isMounted: false,
    inCabin: true,
    speedMult: 1.2,
  };

  const firstEv = stepMonsterAI(stalker, safeCtx, 0.25);
  assert.equal(firstEv.retreatedSafeZone, true);
  assert.equal(firstEv.hitPlayer, false);
  assert.equal(firstEv.triggeredJumpscare, undefined);
  assert.equal(stalker.state, 'retreating');

  const afterOneStepDist = Math.hypot(stalker.x - CABIN_CENTER.x, stalker.z - CABIN_CENTER.z);
  assert.ok(afterOneStepDist > startDist + 1.0, 'Retreating monster must move outward away from cabin');

  // Shadow Puller mid-pull immediately lets go when safe zone triggers
  const puller = createMonsterSimState('safe-puller', 'shadow_puller', CABIN_CENTER.x - 2, CABIN_CENTER.z + 9);
  puller.state = 'pulling';
  puller.pullTimer = 18;
  puller.struggleProgress = 0.4;
  const pullEv = stepMonsterAI(puller, safeCtx, 0.2);
  assert.equal(pullEv.retreatedSafeZone, true);
  assert.equal(pullEv.pullDamage, undefined);
  assert.equal(pullEv.pullTickActive, undefined);
  assert.equal(puller.state, 'retreating');

  // After ~1.6s of fleeing outward, retreating creature finishes and leaves ('passing')
  for (let i = 0; i < 8; i++) {
    stepMonsterAI(stalker, safeCtx, 0.25);
  }
  assert.equal(stalker.state, 'passing');
});

test('shop upgrade prices scale within 80-450 coins while dragonfly cargo Lv3 (600) is the single costliest item', () => {
  const permanentOtherUpgradeIds = [
    'lantern_capacity',
    'bag_expansion',
    'reinforced_cloak',
    'copper_cauldron',
    'sturdy_seal',
    'shortcut_chart',
    'camera_telephoto',
    'camera_wide_angle',
    'wing_tuning',
  ];

  const allOffers = Object.values(SHOP_CATALOG).flatMap((s) => s.offers);
  const cargo3Offer = allOffers.find((o) => o.id === 'dragonfly_cargo_3');
  assert.ok(cargo3Offer);
  assert.equal(cargo3Offer.cost, 600);

  for (const id of permanentOtherUpgradeIds) {
    const offer = allOffers.find((o) => o.id === id);
    assert.ok(offer, `Missing expected upgrade offer ${id}`);
    for (const lvl of [0, 1, 2]) {
      const sampleUpgrades = {
        ...createInitialUpgrades(),
        lanternLevel: lvl,
        bagLevel: lvl,
        cloakLevel: lvl,
        cauldronLevel: lvl,
        fragileSeals: lvl,
        wingLevel: lvl,
        cameraLensLevel: lvl,
        cameraWideAngleLevel: lvl,
      };
      const tierCost = getOfferCost(offer, sampleUpgrades);
      assert.ok(
        tierCost >= 80 && tierCost <= 450,
        `Expected ${id} at tier ${lvl} cost (${tierCost}) to be within [80, 450]`
      );
      assert.ok(
        cargo3Offer.cost > tierCost,
        `Expected dragonfly_cargo_3 (600) to exceed ${id} tier ${lvl} (${tierCost})`
      );
    }
  }

  // Verify Dragonfly Cargo Level 3 is strictly the single highest price across every catalog item
  for (const offer of allOffers) {
    if (offer.id === 'dragonfly_cargo_3') continue;
    assert.ok(
      offer.cost < cargo3Offer.cost,
      `Offer ${offer.id} cost (${offer.cost}) must be strictly below dragonfly_cargo_3 (${cargo3Offer.cost})`
    );
  }
});

test('3-tier dragonfly wooden cargo rack (100/300/600) enforces sequential tiers, carries 4 boxes, swaps cleanly, migrates saves, and localizes', () => {
  let upgrades = createInitialUpgrades();
  const consumables = createInitialConsumables();
  assert.equal(getDragonflyCargoLevel(upgrades), 0);
  assert.equal(getMaxActiveParcels(upgrades), 1);

  // Levels 2 & 3 must be rejected out of order when at Level 0
  const skipLv2 = purchaseShopOffer('dragonfly_workshop', 'dragonfly_cargo_2', 1000, upgrades, consumables);
  assert.equal(skipLv2.ok, false);
  const skipLv3 = purchaseShopOffer('dragonfly_workshop', 'dragonfly_cargo_3', 1000, upgrades, consumables);
  assert.equal(skipLv3.ok, false);

  const lv2Offer = SHOP_CATALOG.dragonfly_workshop.offers.find((o) => o.id === 'dragonfly_cargo_2')!;
  const lv3Offer = SHOP_CATALOG.dragonfly_workshop.offers.find((o) => o.id === 'dragonfly_cargo_3')!;
  assert.equal(lv2Offer.statusLabel(upgrades, consumables), 'Requer Nível 1');
  assert.equal(lv3Offer.statusLabel(upgrades, consumables), 'Requer Nível 1');
  assert.equal(localizeShopStatusLabel('Requer Nível 1', 'en'), 'Requires Level 1');

  // Buy Level 1 (100 coins) -> 1 rear box + 1 in hands = 2 total
  let coins = 1200;
  const buy1 = purchaseShopOffer('dragonfly_workshop', 'dragonfly_dual_cargo', coins, upgrades, consumables);
  assert.equal(buy1.ok, true);
  assert.equal(buy1.barkCoins, 1100);
  upgrades = buy1.upgrades;
  assert.equal(getDragonflyCargoLevel(upgrades), 1);
  assert.equal(getMaxActiveParcels(upgrades), 2);
  assert.equal(lv3Offer.statusLabel(upgrades, consumables), 'Requer Nível 2');
  assert.equal(localizeShopStatusLabel('Requer Nível 2', 'en'), 'Requires Level 2');

  // Level 3 still blocked before Level 2 is bought
  const skipLv3AtLv1 = purchaseShopOffer('dragonfly_workshop', 'dragonfly_cargo_3', coins, upgrades, consumables);
  assert.equal(skipLv3AtLv1.ok, false);

  // Buy Level 2 (300 coins) -> 2 rear boxes + 1 in hands = 3 total
  const buy2 = purchaseShopOffer('dragonfly_workshop', 'dragonfly_cargo_2', buy1.barkCoins, upgrades, consumables);
  assert.equal(buy2.ok, true);
  assert.equal(buy2.barkCoins, 800);
  upgrades = buy2.upgrades;
  assert.equal(getDragonflyCargoLevel(upgrades), 2);
  assert.equal(getMaxActiveParcels(upgrades), 3);

  // Buy Level 3 (600 coins) -> 3 rear boxes + 1 in hands = 4 total
  const buy3 = purchaseShopOffer('dragonfly_workshop', 'dragonfly_cargo_3', buy2.barkCoins, upgrades, consumables);
  assert.equal(buy3.ok, true);
  assert.equal(buy3.barkCoins, 200);
  upgrades = buy3.upgrades;
  assert.equal(getDragonflyCargoLevel(upgrades), 3);
  assert.equal(getMaxActiveParcels(upgrades), 4);
  assert.equal(lv3Offer.statusLabel(upgrades, consumables), 'INSTALADO');
  assert.equal(localizeShopStatusLabel('INSTALADO', 'en'), 'INSTALLED');

  // All 3 cargo tiers have English copy
  for (const id of ['dragonfly_dual_cargo', 'dragonfly_cargo_2', 'dragonfly_cargo_3']) {
    const offer = SHOP_CATALOG.dragonfly_workshop.offers.find((o) => o.id === id)!;
    const enCopy = getShopOfferCopy(id, 'en', offer);
    assert.notEqual(enCopy.name, offer.name);
    assert.notEqual(enCopy.effectText, offer.effectText);
  }

  // Accept & pack 4 simultaneous orders (1 in hands + 3 on dragonfly wooden rack)
  const o1 = generateRandomDeliveryOrder(41, () => 0.05, 'mushroom_skylight');
  const o2 = generateRandomDeliveryOrder(42, () => 0.15, 'mirror_bridge');
  const o3 = generateRandomDeliveryOrder(43, () => 0.25, 'willow_root');
  const o4 = generateRandomDeliveryOrder(44, () => 0.35, 'mushroom_skylight');
  const deliveries = [o1, o2, o3, o4];

  let activeIds: string[] = [];
  for (const ord of deliveries) {
    const sel = selectOrderContracts(ord.id, activeIds, deliveries, [], null, true, getMaxActiveParcels(upgrades));
    assert.equal(sel.ok, true);
    activeIds = sel.activeContractOrderIds;
  }
  assert.equal(activeIds.length, 4);

  let potions = {
    ...createEmptyPotions(),
    elixir_orvalho: 4,
    tonico_nevoa: 4,
    essencia_cinzas: 4,
  };
  let parcels: CarriedParcel[] = [];
  for (let i = 0; i < deliveries.length; i++) {
    const pk = packOrderIntoCarriedParcels(
      deliveries[i],
      potions,
      parcels,
      activeIds,
      getMaxActiveParcels(upgrades),
      false
    );
    assert.equal(pk.ok, true);
    assert.equal(pk.packedSlot, i === 0 ? 'hand' : 'rack');
    potions = pk.craftedPotions;
    parcels = pk.carriedParcels;
  }
  assert.equal(parcels.length, 4);
  assert.equal(parcels.filter((p) => p.slot === 'hand').length, 1);
  assert.equal(parcels.filter((p) => p.slot === 'rack').length, 3);

  // Cyclic [5] swap visits all 4 carried orders in hands
  const visitedHandOrders = new Set<string>([parcels[0].orderId]);
  let rotated = parcels;
  for (let step = 0; step < 3; step++) {
    const sw = swapCarriedParcelSlots(rotated, 'en');
    assert.equal(sw.ok, true);
    rotated = sw.parcels;
    visitedHandOrders.add(rotated[0].orderId);
  }
  assert.equal(visitedHandOrders.size, 4);

  // Preferred target swap brings a specific rack order directly to 'hand'
  const directSwap = swapCarriedParcelSlots(rotated, 'pt-BR', o3.id);
  assert.equal(directSwap.ok, true);
  assert.equal(directSwap.parcels[0].orderId, o3.id);
  assert.equal(directSwap.parcels[0].slot, 'hand');
  assert.equal(directSwap.parcels.filter((p) => p.slot === 'rack').length, 3);

  // Save serialization preserves 4 active contracts + 4 carried parcels & migrates legacy dual cargo
  const saved4 = sanitizeSerializableProgress({
    day: 5,
    hourFloat: 20.0,
    score: 900,
    bestScore: 900,
    barkCoins: 200,
    upgrades,
    activeContractOrderIds: activeIds,
    carriedParcels: parcels,
    deliveries,
  });
  assert.ok(saved4);
  assert.equal(saved4.upgrades.dragonflyCargoLevel, 3);
  assert.equal(saved4.activeContractOrderIds?.length, 4);
  assert.equal(saved4.carriedParcels?.length, 4);

  const legacyDual = sanitizeSerializableProgress({
    day: 3,
    upgrades: {
      ...createInitialUpgrades(),
      dragonflyCargoLevel: undefined as unknown as number,
      dragonflyDualCargo: true,
    },
  });
  assert.equal(legacyDual?.upgrades.dragonflyCargoLevel, 1);
  assert.equal(legacyDual?.upgrades.dragonflyDualCargo, true);
});

test('bathymetric lakes transition from shallow borders to deep centers and remain clear of roads and bridges', () => {
  assert.ok(FOREST_LAKES.length >= 6);
  for (const lake of FOREST_LAKES) {
    const centerSample = sampleLakeStateAt(lake.x, lake.z);
    assert.equal(centerSample.inLake, true);
    assert.equal(centerSample.zone, 'deep');
    assert.ok(centerSample.depth > 1.8, `Expected deep lake basin for ${lake.id}, got ${centerSample.depth}`);
    assert.equal(waterSurfaceHeightAt(lake.x, lake.z), lake.waterLevel);

    // Shallow rim near shore (~84% radius) must be shallower than center and classify as shallow
    const rimX = lake.x + lake.radius * 0.82;
    const rimSample = sampleLakeStateAt(rimX, lake.z);
    assert.equal(rimSample.inLake, true);
    assert.ok(rimSample.depth < centerSample.depth);
    assert.equal(rimSample.zone, 'shallow');
    assert.equal(isPointNearAnyRoadOrBridge(lake.x, lake.z, 2.0), false);
  }

  // Footstep detector differentiates stone crossroads vs lake water
  assert.equal(detectFootstepSurface(0, 24), 'stone');
  assert.equal(detectFootstepSurface(FOREST_LAKES[0].x, FOREST_LAKES[0].z), 'water');
});

test('player water physics support shallow wading slowdown, deep buoyant swimming/diving, and walkable lily pads', () => {
  const colliders = createStaticColliders();
  const lake = FOREST_LAKES[0];

  // 1. Shallow wading slows movement vs dry ground
  const dryBody: PlayerBodyState = {
    x: 0,
    y: groundHeightAt(0, 24),
    z: 24,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: 0,
    pitch: 0,
    grounded: true,
    coyoteTimer: 0.1,
    jumpBufferTimer: 0,
    walkDistance: 0,
    isMounted: false,
  };
  const shallowX = lake.x + lake.radius * 0.82;
  const shallowBody: PlayerBodyState = {
    x: shallowX,
    y: groundHeightAt(shallowX, lake.z),
    z: lake.z,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: 0,
    pitch: 0,
    grounded: true,
    coyoteTimer: 0.1,
    jumpBufferTimer: 0,
    walkDistance: 0,
    isMounted: false,
  };
  for (let i = 0; i < 30; i++) {
    stepPlayerMovement(
      dryBody,
      { forward: 1, strafe: 0, sprint: false, jumpJustPressed: false, jumpHeld: false, ascend: 0 },
      1 / 60,
      colliders,
      100
    );
    const resShallow = stepPlayerMovement(
      shallowBody,
      { forward: 1, strafe: 0, sprint: false, jumpJustPressed: false, jumpHeld: false, ascend: 0 },
      1 / 60,
      colliders,
      100
    );
    assert.equal(resShallow.waterZone, 'shallow');
  }
  assert.ok(shallowBody.walkDistance < dryBody.walkDistance, 'Shallow water should slow walking');

  // 2. Deep water enters buoyant swim mode, supports diving (ascend=-1) & submergedEye, and rising (ascend=+1)
  const deepBody: PlayerBodyState = {
    x: lake.x,
    y: lake.waterLevel - 0.5,
    z: lake.z,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: 0,
    pitch: 0,
    grounded: false,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    walkDistance: 0,
    isMounted: false,
  };
  let sawSubmerged = false;
  for (let i = 0; i < 55; i++) {
    const resDive = stepPlayerMovement(
      deepBody,
      { forward: 0, strafe: 0, sprint: false, jumpJustPressed: false, jumpHeld: false, ascend: -1 },
      1 / 60,
      colliders,
      100
    );
    assert.equal(resDive.waterZone, 'deep');
    if (resDive.submergedEye) sawSubmerged = true;
  }
  assert.equal(sawSubmerged, true, 'Diving in deep lake should submerge eye below water surface');
  assert.ok(deepBody.y >= groundHeightAt(lake.x, lake.z) - 0.01);

  // 3. Large walkable lily pads act as solid floating platforms above water
  const aqFlora = generateLakeAquaticFlora();
  const walkablePad = aqFlora.lilyPads.find((p) => p.walkable);
  assert.ok(walkablePad, 'Expected walkable lily pads generated on lakes');
  const padY = walkableLilyPadHeightAt(walkablePad.x, walkablePad.z, aqFlora.lilyPads);
  assert.ok(Number.isFinite(padY) && padY > waterSurfaceHeightAt(walkablePad.x, walkablePad.z));
});

test('aquatic and terrestrial procedural flora populate lakes, biome flower clusters, berry bushes, and ~18% fruit trees', () => {
  const aq = generateLakeAquaticFlora();
  assert.ok(aq.lilyPads.length >= 40);
  assert.ok(aq.aquaticFlowers.length >= 16);
  for (const pad of aq.lilyPads) {
    assert.equal(sampleLakeStateAt(pad.x, pad.z).inLake, true);
  }

  // Procedural 2D fBM varies across space within [0, 1]
  const nA = fbmNoise2D(1.2, 3.4);
  const nB = fbmNoise2D(14.7, -9.1);
  assert.ok(nA >= 0 && nA <= 1 && nB >= 0 && nB <= 1);
  assert.notEqual(nA, nB);
  assert.ok(proceduralNoise2D(2.5, 4.5) >= -1.5 && proceduralNoise2D(2.5, 4.5) <= 1.5);

  const forest = generateFullMapForestLayout();
  const pineRots = forest.treeCoords.map((_, idx) => (idx * 1.37) % (Math.PI * 2));
  const twisted = buildTwistedTreeGeometries();
  const flora = generateTerrestrialFloraLayout({
    treeCoords: forest.treeCoords,
    pineRots,
    twistedCoords: forest.twistedCoords,
    twistedLocalCanopies: twisted.canopies.map((c) => ({ x: c.center.x, y: c.center.y, z: c.center.z })),
  });
  twisted.trunkGeometry.dispose();
  twisted.foliageGeometry.dispose();

  assert.ok(flora.meadowDaisies.length > 50);
  assert.ok(flora.meadowSpikes.length > 40);
  assert.ok(flora.forestBells.length > 40);
  assert.ok(flora.forestOrchids.length > 30);
  assert.ok(flora.commonShrubs.length > 80);
  assert.ok(flora.berryBushes.length >= 20);

  const totalTrees = forest.treeCoords.length + forest.twistedCoords.length;
  const fruitRatio = flora.fruitTrees.length / totalTrees;
  assert.ok(
    fruitRatio > 0.12 && fruitRatio < 0.24,
    `Expected ~18% fruit tree ratio, got ${(fruitRatio * 100).toFixed(1)}%`
  );
  for (const ft of flora.fruitTrees) {
    assert.ok(ft.fruitAnchors.length >= 3);
  }
  for (const bb of flora.berryBushes) {
    assert.equal(sampleLakeStateAt(bb.x, bb.z).inLake, false);
    assert.equal(isPointNearAnyRoadOrBridge(bb.x, bb.z, 2.0), false);
  }
});

test('mergeCompatibleGeometries merges mixed indexed cones/cylinders and non-indexed polyhedra without returning null', () => {
  const addColor = (geo: THREE.BufferGeometry, r: number, g: number, b: number) => {
    const count = geo.attributes.position.count;
    const cols = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      cols[i * 3] = r;
      cols[i * 3 + 1] = g;
      cols[i * 3 + 2] = b;
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    return geo;
  };

  // 1. Exact reproduction of 12-part lotus geometry (11 indexed cones + non-indexed Dodecahedron at index 11)
  const lotusParts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 11; i++) {
    lotusParts.push(addColor(new THREE.ConeGeometry(0.08, 0.2, 4), 1, 1, 1));
  }
  lotusParts.push(addColor(new THREE.DodecahedronGeometry(0.055, 0), 1, 0.85, 0.28));

  const lotusGeo = mergeCompatibleGeometries(lotusParts);
  lotusParts.forEach((p) => p.dispose());
  assert.ok(lotusGeo);
  assert.ok(lotusGeo.boundingSphere !== null);
  assert.ok(lotusGeo.attributes.position.count > 0);
  assert.ok(lotusGeo.attributes.color.count === lotusGeo.attributes.position.count);

  const lotusMesh = new THREE.InstancedMesh(lotusGeo, new THREE.MeshBasicMaterial(), 4);
  lotusMesh.computeBoundingSphere();
  assert.ok(lotusMesh.boundingSphere !== null);
  lotusGeo.dispose();
  (lotusMesh.material as THREE.Material).dispose();

  // 2. Flower spike mix (indexed Cylinder + non-indexed Octahedra) and hanging fruit mix (Dodecahedron + Cylinder)
  const spikeParts = [
    addColor(new THREE.CylinderGeometry(0.018, 0.025, 0.42, 4), 0.4, 0.64, 0.38),
    addColor(new THREE.OctahedronGeometry(0.055, 0), 1, 1, 1),
  ];
  const spikeGeo = mergeCompatibleGeometries(spikeParts);
  spikeParts.forEach((p) => p.dispose());
  assert.ok(spikeGeo.boundingSphere !== null && spikeGeo.attributes.position.count > 0);
  spikeGeo.dispose();

  const orb = new THREE.DodecahedronGeometry(0.24, 0);
  const stem = new THREE.CylinderGeometry(0.03, 0.04, 0.14, 4);
  const fruitGeo = mergeCompatibleGeometries([orb, stem]);
  orb.dispose();
  stem.dispose();
  assert.ok(fruitGeo.boundingSphere !== null && fruitGeo.attributes.position.count > 0);
  const fruitMesh = new THREE.InstancedMesh(fruitGeo, new THREE.MeshBasicMaterial(), 2);
  fruitMesh.computeBoundingSphere();
  assert.ok(fruitMesh.boundingSphere !== null);
  fruitGeo.dispose();
  (fruitMesh.material as THREE.Material).dispose();
});

test('Polaroid gallery memos & date stamps sanitize, render handwritten on the 3D corkboard, hit-test slots, and round-trip in saveData', () => {
  // 1. Default date stamp formatting (pt-BR & en)
  assert.equal(formatDefaultPolaroidDateStamp(3, '21:45', 'pt-BR'), 'Dia 3 · 21:45');
  assert.equal(formatDefaultPolaroidDateStamp(3, '21:45', 'en'), 'Day 3 · 21:45');
  assert.equal(
    formatRealCalendarDateStamp(new Date(2026, 11, 14), 'pt-BR'),
    '14/12/2026'
  );
  assert.equal(
    formatRealCalendarDateStamp(new Date(2026, 11, 14), 'en'),
    '12/14/2026'
  );

  // 2. Sanitization clamps lengths, strips newlines, and rejects unknown keys
  const meta = sanitizePolaroidMemoMeta({
    memo: '  Visto\nperto do riacho '.padEnd(POLAROID_MEMO_MAX_LENGTH + 15, 'x'),
    dateStamp: 'Dia\t12 · 23:55 extra extra extra',
  });
  assert.ok(meta.memo.length <= POLAROID_MEMO_MAX_LENGTH);
  assert.ok(!meta.memo.includes('\n'));
  assert.ok(meta.dateStamp.length <= POLAROID_DATE_STAMP_MAX_LENGTH);

  const sanitizedMap = sanitizePolaroidMemosMap({
    shadow_puller: { memo: 'Atrás do pinheiro torto', dateStamp: 'Dia 2 · 22:10' },
    scenic_2_100: { memo: 'Névoa dourada', dateStamp: 'Dia 2 · 18:15' },
    invalid_random_key: { memo: 'Should be ignored', dateStamp: 'Dia 1' },
    fox: { memo: '', dateStamp: '' },
  });
  assert.deepEqual(Object.keys(sanitizedMap).sort(), ['scenic_2_100', 'shadow_puller']);

  // 3. Pin entry resolution & fallback language localization
  const scenic = [
    {
      id: 'scenic_2_100',
      label: 'Floresta · Dia 2',
      day: 2,
      clockText: '18:15',
      dateStamp: 'Dia 2 · 18:15',
      dataUrl: 'data:image/png;base64,AAA',
    },
  ];
  const pins = buildPhotoGalleryPinEntries(
    ['shadow_puller', 'fox'],
    {},
    scenic,
    'pt-BR',
    sanitizedMap
  );
  assert.equal(pins.length, 3);
  const shadowPin = pins.find((p) => p.id === 'shadow_puller')!;
  const foxPin = pins.find((p) => p.id === 'fox')!;
  const scenicPin = pins.find((p) => p.id === 'scenic_2_100')!;
  assert.equal(shadowPin.caption, 'Atrás do pinheiro torto');
  assert.equal(shadowPin.isCustomMemo, true);
  assert.equal(shadowPin.dateStamp, 'Dia 2 · 22:10');
  assert.equal(foxPin.isCustomMemo, false);
  assert.equal(foxPin.caption, foxPin.defaultCaption);
  assert.equal(scenicPin.caption, 'Névoa dourada');

  // 4. Canvas drawing outputs handwritten Caveat font, memo caption, and date stamp
  const texts: string[] = [];
  const fontsUsed: string[] = [];
  const spyCtx = {
    imageSmoothingEnabled: true,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '',
    textAlign: 'left',
    letterSpacing: '0px',
    fillRect: () => {},
    strokeRect: () => {},
    beginPath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    quadraticCurveTo: () => {},
    arc: () => {},
    fill: () => {},
    stroke: () => {},
    save: () => {},
    restore: () => {},
    translate: () => {},
    rotate: () => {},
    scale: () => {},
    fillText: (txt: string) => {
      texts.push(txt);
      fontsUsed.push(String(spyCtx.font));
    },
    measureText: (txt: string) => ({ width: txt.length * 6 }),
    drawImage: () => {},
  };
  const spyCanvas = {
    width: PHOTO_GALLERY_CANVAS_WIDTH * 2,
    height: PHOTO_GALLERY_CANVAS_HEIGHT * 2,
    getContext: () => spyCtx,
  } as unknown as HTMLCanvasElement;

  const stats = drawCabinPhotoGalleryCanvas(
    spyCanvas,
    ['shadow_puller', 'fox'],
    {},
    scenic,
    'pt-BR',
    sanitizedMap
  );
  assert.equal(stats.totalPinned, 3);
  assert.ok(texts.some((t) => t.includes('Atrás do pinheiro')));
  assert.ok(texts.includes('Dia 2 · 22:10'));
  assert.ok(texts.some((t) => t.includes('Névoa dourada')));
  assert.ok(fontsUsed.some((f) => f.includes(POLAROID_HANDWRITING_FONT_FAMILY)));

  // 5. Slot hit detection maps coordinates of slot #1 directly to index 1
  const layouts = computePhotoGallerySlotLayouts(
    PHOTO_GALLERY_CANVAS_WIDTH,
    PHOTO_GALLERY_CANVAS_HEIGHT
  );
  assert.equal(
    findPhotoGalleryPinIndexAtPoint(layouts[1].centerX, layouts[1].centerY, 3),
    1
  );
  assert.equal(
    findPhotoGalleryPinIndexAtPoint(layouts[10].centerX, layouts[10].centerY, 3),
    null
  );

  // 6. Save data persists photoMemos inside bestiary without exceeding Firestore <=40 top-level snapshot keys
  const saved = sanitizeSerializableProgress({
    day: 2,
    bestiary: {
      unlocked: true,
      discoveredIds: ['shadow_puller'],
      lastPage: 1,
      photoMemos: {
        shadow_puller: { memo: 'Cuidado na ponte!', dateStamp: 'Dia 2 · 23:05' },
        bad_key: { memo: 'nope', dateStamp: 'nope' },
      },
    },
  });
  assert.ok(saved !== null);
  assert.ok(Object.keys(saved).length <= 40);
  assert.deepEqual(saved.bestiary?.photoMemos, {
    shadow_puller: { memo: 'Cuidado na ponte!', dateStamp: 'Dia 2 · 23:05' },
  });
});

test('bluish forest fog activates automatically at night/dusk and stays disabled during day/afternoon', () => {
  // Daytime & afternoon stay completely free of bluish night fog
  for (const dayHour of [7.5, 9.0, 12.0, START_HOUR, 16.5]) {
    const atmo = computeAtmosphere(dayHour);
    assert.equal(computeNightBlueFogFactor(dayHour), 0);
    assert.equal(atmo.nightBlueFogFactor, 0);
    assert.equal(atmo.fogHex, 0x735b46);
    assert.equal(atmo.fogNear, 15);
    assert.equal(atmo.fogFar, 62);
  }

  // Smooth dusk onset (including resting in cabin bed [E] to REST_TO_DUSK_HOUR = 17.75)
  const duskStart = computeAtmosphere(17.25);
  const bedRestDusk = computeAtmosphere(REST_TO_DUSK_HOUR);
  assert.ok(duskStart.nightBlueFogFactor > 0 && duskStart.nightBlueFogFactor < 0.5);
  assert.ok(bedRestDusk.nightBlueFogFactor > 0.7 && bedRestDusk.nightBlueFogFactor < 1.0);
  assert.ok(bedRestDusk.fogFar < duskStart.fogFar);

  // Full night across the forest uses bluish mist (0x222947)
  for (const nightHour of [20.5, 23.0, 23.5, 2.0]) {
    const atmo = computeAtmosphere(nightHour);
    assert.equal(atmo.nightBlueFogFactor, 1);
    assert.equal(atmo.fogHex, 0x222947);
    assert.ok(atmo.fogNear <= 3.5);
    assert.ok(atmo.fogFar <= 20);
  }

  // Smooth fade-out at dawn until full daylight at 07:30
  const dawnEarly = computeAtmosphere(5.0);
  const dawnMid = computeAtmosphere(6.25);
  const morningClear = computeAtmosphere(7.5);
  assert.ok(dawnEarly.nightBlueFogFactor > dawnMid.nightBlueFogFactor);
  assert.ok(dawnMid.nightBlueFogFactor > morningClear.nightBlueFogFactor);
  assert.equal(morningClear.nightBlueFogFactor, 0);
  assert.equal(morningClear.fogHex, 0x735b46);
});

test('Polaroid raise choreography smoothly lifts camera from neck chest rest to eye level with continuous strap', () => {
  const pickupEnd = evaluateStudyPickupChoreography(1.0);
  const chestRest = evaluatePolaroidRaiseChoreography(0);
  const midLift = evaluatePolaroidRaiseChoreography(0.45);
  const atEye = evaluatePolaroidRaiseChoreography(1.0);

  // Starts seamlessly from the chest/neck resting pose at the end of pickup
  assert.ok(Math.abs(chestRest.camPos[1] - pickupEnd.camPos[1]) < 0.001);
  assert.ok(Math.abs(chestRest.camPos[2] - pickupEnd.camPos[2]) < 0.001);
  assert.ok(Math.abs(chestRest.camRot[0] - pickupEnd.camRot[0]) < 0.001);

  // Monotonically rises upward toward eye level and centers rear eyepiece (+0.044 offset -> eye x=0, y=0)
  assert.ok(midLift.camPos[1] > chestRest.camPos[1]);
  assert.ok(atEye.camPos[1] > midLift.camPos[1]);
  assert.ok(Math.abs(atEye.camPos[0] - 0.044) < 0.005);
  assert.ok(Math.abs(atEye.camPos[1] - -0.09) < 0.005);
  assert.ok(atEye.camPos[2] > midLift.camPos[2]);

  // Continuous strap loop always keeps its crown behind the neck (world Z > 0) and widens around face at eye level
  const strapCrownZ = (pose: ReturnType<typeof evaluatePolaroidRaiseChoreography>) =>
    pose.camPos[2] + Math.sin(pose.strapRotX) * 0.242 * pose.strapScale[1];
  assert.ok(strapCrownZ(chestRest) > 0.12);
  assert.ok(strapCrownZ(midLift) > 0.08);
  assert.ok(strapCrownZ(atEye) > 0.1);
  assert.ok(atEye.strapScale[0] >= chestRest.strapScale[0]);
});

test('Polaroid print strap stays tautly attached to both camera lugs and wraps behind the nape throughout photo printing', () => {
  const camDummy = new THREE.Group();
  const lugL = new THREE.Object3D();
  lugL.position.set(-0.102, 0.056, 0.006);
  const lugR = new THREE.Object3D();
  lugR.position.set(0.102, 0.056, 0.006);
  camDummy.add(lugL, lugR);

  const lugPosL = new THREE.Vector3();
  const lugPosR = new THREE.Vector3();
  const rightAxis = new THREE.Vector3();
  const ptsL = Array.from({ length: POLAROID_PRINT_STRAP_SEGMENTS + 1 }, () => new THREE.Vector3());
  const ptsR = Array.from({ length: POLAROID_PRINT_STRAP_SEGMENTS + 1 }, () => new THREE.Vector3());

  for (const p of [0.01, 0.14, 0.5, 0.86, 0.99]) {
    const raiseT = p < 0.14 ? p / 0.14 : p > 0.86 ? (1 - p) / 0.14 : 1;
    const smoothRaise = raiseT * raiseT * (3 - 2 * raiseT);
    camDummy.position.set(
      THREE.MathUtils.lerp(0.0, 0.04, smoothRaise),
      THREE.MathUtils.lerp(-0.48, -0.1, smoothRaise),
      THREE.MathUtils.lerp(-0.34, -0.43, smoothRaise)
    );
    camDummy.rotation.set(
      THREE.MathUtils.lerp(-0.3, -0.12, smoothRaise),
      THREE.MathUtils.lerp(0.12, -0.24, smoothRaise),
      0.03
    );
    camDummy.updateMatrixWorld(true);
    lugL.getWorldPosition(lugPosL);
    lugR.getWorldPosition(lugPosR);
    rightAxis.set(1, 0, 0).applyQuaternion(camDummy.quaternion).normalize();

    computePolaroidPrintStrapSidePoints(lugPosL, -1, rightAxis, 0, ptsL);
    computePolaroidPrintStrapSidePoints(lugPosR, 1, rightAxis, 0, ptsR);

    assert.ok(ptsL[0].distanceTo(lugPosL) < 1e-6, 'Left strap start stays pinned to left lug');
    assert.ok(ptsR[0].distanceTo(lugPosR) < 1e-6, 'Right strap start stays pinned to right lug');
    assert.ok(
      ptsL[POLAROID_PRINT_STRAP_SEGMENTS].z > 0.05 && ptsR[POLAROID_PRINT_STRAP_SEGMENTS].z > 0.05,
      'Both strap ends meet cleanly behind the neck/nape'
    );
    for (let i = 0; i < POLAROID_PRINT_STRAP_SEGMENTS; i++) {
      assert.ok(ptsL[i].distanceTo(ptsL[i + 1]) > 0.02, 'Left strap segment stays taut without collapsing');
      assert.ok(ptsR[i].distanceTo(ptsR[i + 1]) > 0.02, 'Right strap segment stays taut without collapsing');
    }
  }
});

test('new biome flowers, tree/bush fruits, owl feather, and bat wing craft deliverable potions & field recipes', () => {
  assert.equal(INGREDIENT_LIST.length, 15);
  assert.equal(FAUNA_SPECIES_META.owl.ingredientId, 'pena_coruja');

  for (const ing of INGREDIENT_LIST) {
    assert.ok(INGREDIENT_SPRITES[ing.id], `Missing ingredient sprite for ${ing.id}`);
  }
  for (const pid of ALL_POTION_IDS) {
    assert.ok(POTION_SPRITES[pid], `Missing potion sprite for ${pid}`);
    assert.ok(getPotionIngredients(pid).length >= 2);
  }

  // Complex 3-ingredient delivery potions (including 3 new bat-wing + flower combinations)
  const nectar = evaluateCauldronMix(['flor_campo', 'frutinha_arbusto', 'resina']);
  assert.equal(nectar.state, 'ready');
  assert.equal(nectar.craftResult?.potionId, 'nectar_campestre');
  assert.equal(isComplexPotion('nectar_campestre'), true);

  const infusao = evaluateCauldronMix(['flor_floresta', 'fruta_silvestre', 'pena_coruja']);
  assert.equal(infusao.state, 'ready');
  assert.equal(infusao.craftResult?.potionId, 'infusao_silvestre');

  const filtro = evaluateCauldronMix(['flor_agua', 'flor_orvalho', 'resina']);
  assert.equal(filtro.state, 'ready');
  assert.equal(filtro.craftResult?.potionId, 'filtro_lacustre');

  const crepusculo = evaluateCauldronMix(['flor_floresta', 'fruta_silvestre', 'oleo_luminoso']);
  assert.equal(crepusculo.state, 'ready');
  assert.equal(crepusculo.craftResult?.potionId, 'elixir_crepusculo');

  const soroAsa = evaluateCauldronMix(['flor_floresta', 'asa_morcego', 'flor_orvalho']);
  assert.equal(soroAsa.state, 'ready');
  assert.equal(soroAsa.craftResult?.potionId, 'soro_asa_noturna');
  assert.equal(isComplexPotion('soro_asa_noturna'), true);

  const orvalhoLunar = evaluateCauldronMix(['flor_agua', 'asa_morcego', 'resina']);
  assert.equal(orvalhoLunar.state, 'ready');
  assert.equal(orvalhoLunar.craftResult?.potionId, 'orvalho_lunar');
  assert.equal(isComplexPotion('orvalho_lunar'), true);

  const asaDourada = evaluateCauldronMix(['flor_campo', 'pena_coruja', 'oleo_luminoso']);
  assert.equal(asaDourada.state, 'ready');
  assert.equal(asaDourada.craftResult?.potionId, 'elixir_asa_dourada');
  assert.equal(isComplexPotion('elixir_asa_dourada'), true);

  // 2-ingredient field & oil recipes (including eco noturno & oleo morcego)
  const floralTonic = evaluateCauldronMix(['flor_campo', 'frutinha_arbusto']);
  assert.equal(floralTonic.state, 'ready');
  assert.equal(floralTonic.craftResult?.recipeId, 'tonico_floral');
  assert.equal(floralTonic.craftResult?.sprintTonicGain, 1);
  assert.equal(floralTonic.craftResult?.healthPotionGain, 1);

  const lakeBalm = evaluateCauldronMix(['flor_agua', 'fruta_silvestre']);
  assert.equal(lakeBalm.state, 'ready');
  assert.equal(lakeBalm.craftResult?.recipeId, 'unguento_lacustre');
  assert.equal(lakeBalm.craftResult?.warmElixirGain, 1);

  const plumeOil = evaluateCauldronMix(['pena_coruja', 'oleo_luminoso']);
  assert.equal(plumeOil.state, 'ready');
  assert.equal(plumeOil.craftResult?.recipeId, 'oleo_plumagem');
  assert.equal(plumeOil.craftResult?.kind, 'lantern_oil');

  const ecoNoturno = evaluateCauldronMix(['asa_morcego', 'flor_campo']);
  assert.equal(ecoNoturno.state, 'ready');
  assert.equal(ecoNoturno.craftResult?.recipeId, 'elixir_eco_noturno');
  assert.equal(ecoNoturno.craftResult?.soundFlaskGain, 1);

  const oleoMorcego = evaluateCauldronMix(['asa_morcego', 'oleo_luminoso']);
  assert.equal(oleoMorcego.state, 'ready');
  assert.equal(oleoMorcego.craftResult?.recipeId, 'oleo_morcego');
  assert.equal(oleoMorcego.craftResult?.kind, 'lantern_oil');
});

test('nights 1-2 only serve simple 1x orders while day 3 introduces mid complex and day 4+ unlocks bat-wing late orders <= 100 coins', () => {
  for (const day of [1, 2]) {
    const orders = createOrdersForDay(day, 1);
    for (const o of orders) {
      assert.equal(isComplexPotion(o.potionId), false, `Day ${day} should only spawn simple orders`);
      assert.equal(getOrderRequiredCount(o), 1, `Day ${day} should only require 1 bottle`);
    }
  }

  // Day 3 introduces mid-tier complex orders (nectar_campestre / filtro_lacustre) alongside simple orders
  const night3 = createOrdersForDay(3, 5);
  assert.ok(night3.some((o) => !isComplexPotion(o.potionId)));
  assert.ok(night3.some((o) => isComplexPotion(o.potionId)));
  for (const o of night3) {
    assert.ok(
      !['soro_asa_noturna', 'orvalho_lunar', 'elixir_asa_dourada'].includes(o.potionId),
      `Day 3 should not unlock late bat-wing potion ${o.potionId} yet`
    );
  }

  // Day 4+ unlocks late deep-forest & bat-wing potions
  const night6 = createIndependentOrdersForNight(3, 15, () => 0.72, 6);
  assert.ok(night6.some((o) => isComplexPotion(o.potionId)));

  const replenishedDay1 = replenishDeliveredOrderSlot(
    createOrdersForDay(1, 1),
    createOrdersForDay(1, 1)[0].id,
    10,
    () => 0.9,
    1
  );
  assert.equal(isComplexPotion(replenishedDay1.newOrder.potionId), false);
  assert.equal(getOrderRequiredCount(replenishedDay1.newOrder), 1);

  // Strict max <= 100 coins cap even with max bonuses + double complex order
  const maxUpgrades = { ...createInitialUpgrades(), fragileSeals: 3, bagLevel: 3 };
  for (const pid of ALL_POTION_IDS) {
    for (const reqCount of [1, 2] as const) {
      for (const tag of ['entrega urgente', 'receita pura', 'selo noturno'] as const) {
        const reward = computeDeliveryReward(
          {
            id: `test-${pid}-${reqCount}-${tag}`,
            orderNumber: 10,
            potionId: pid,
            potionName: pid,
            requiredCount: reqCount,
            recipeLabel: pid,
            townId: 'willow_root',
            townName: 'Raiz do Salgueiro',
            recipient: 'Teste',
            houseId: 'house-1',
            houseNumber: 1,
            houseLabel: 'Casa 1',
            tag,
            x: 0,
            z: 0,
            delivered: false,
          },
          maxUpgrades
        );
        assert.ok(reward.coins >= 1 && reward.coins <= 100, `Coins ${reward.coins} exceeded 100 cap`);
      }
    }
  }

  // Complex orders pay strictly more than simple orders with matching tag/count
  const sampleSimple = computeDeliveryReward(
    {
      id: 's1',
      orderNumber: 1,
      potionId: SIMPLE_POTION_IDS[0],
      potionName: SIMPLE_POTION_IDS[0],
      requiredCount: 1,
      recipeLabel: SIMPLE_POTION_IDS[0],
      townId: 'mushroom_skylight',
      townName: 'Clarabóia',
      recipient: 'Morador',
      houseId: 'h1',
      houseNumber: 1,
      houseLabel: 'Casa 1',
      tag: 'receita pura',
      x: 0,
      z: 0,
      delivered: false,
    },
    createInitialUpgrades()
  );
  const sampleComplex = computeDeliveryReward(
    {
      id: 'c1',
      orderNumber: 5,
      potionId: COMPLEX_POTION_IDS[0],
      potionName: COMPLEX_POTION_IDS[0],
      requiredCount: 1,
      recipeLabel: COMPLEX_POTION_IDS[0],
      townId: 'mushroom_skylight',
      townName: 'Clarabóia',
      recipient: 'Morador',
      houseId: 'h1',
      houseNumber: 1,
      houseLabel: 'Casa 1',
      tag: 'receita pura',
      x: 0,
      z: 0,
      delivered: false,
    },
    createInitialUpgrades()
  );
  assert.ok(sampleComplex.coins > sampleSimple.coins);
});

test('dense shrubs and grass tufts frame cabin perimeter safely without blocking porch or cabin interior', () => {
  const forest = generateFullMapForestLayout();
  const pineRots = forest.treeCoords.map((_, idx) => (idx * 1.37) % (Math.PI * 2));
  const flora = generateTerrestrialFloraLayout({
    treeCoords: forest.treeCoords,
    pineRots,
    twistedCoords: forest.twistedCoords,
    twistedLocalCanopies: [],
  });
  assert.ok(flora.commonShrubs.length >= 900);
  assert.ok(flora.grassTufts.length >= 1600);

  // Cabin interior and porch front corridor must stay unobstructed
  assert.equal(isCabinPerimeterSafe(0, 0), false);
  assert.equal(isCabinPerimeterSafe(0, 5.5), false);
  // Outer back/side cabin perimeter should allow natural shrub/grass clusters
  assert.equal(isCabinPerimeterSafe(-6.8, -5.2), true);
  assert.equal(isCabinPerimeterSafe(7.4, -2.5), true);
});

test('cabin interior lighting balance harmonizes day window sunlight, night warm hearth/candles, and 10-light shader budget', () => {
  assert.ok(
    PS1_WORLD_LIGHT_COUNT >= 10,
    'PS1_WORLD_LIGHT_COUNT must hold central lamp, hearth, all 4 candles, cauldron, and all 3 windows simultaneously'
  );

  const midday = computeCabinLightDayNightBalance(13.5, 0);
  const dusk = computeCabinLightDayNightBalance(18.2, 0);
  const midnight = computeCabinLightDayNightBalance(23.5, 0);

  assert.equal(midday.nightFactor, 0);
  assert.equal(midnight.nightFactor, 1);
  assert.ok(dusk.nightFactor > 0.2 && dusk.nightFactor < 0.8);
  assert.ok(
    midnight.artificialWarmBoost > midday.artificialWarmBoost,
    'Warm hearth & candles shine stronger at night while staying gentler during midday'
  );
  assert.ok(
    midday.windowNaturalFactor > midnight.windowNaturalFactor,
    'Window daylight contribution peaks during daytime'
  );

  const dayWin = computeCabinWindowAppearance(14.0, 0, true, 0);
  const nightWin = computeCabinWindowAppearance(23.0, 0, true, 0);
  const closedWin = computeCabinWindowAppearance(14.0, 0, false, 0);
  const lightningWin = computeCabinWindowAppearance(23.0, 0.8, true, 0.9);

  assert.ok(dayWin.beamOpacity > nightWin.beamOpacity);
  assert.ok(dayWin.beamOpacity > closedWin.beamOpacity * 4);
  assert.ok(lightningWin.beamOpacity > nightWin.beamOpacity * 2);
});

test('world signposts keep posts clear of text faces and stay lowered to comfortable player height', () => {
  // Crossroads double-sided signposts: lower post terminates at or below board bottom so neither text plane is occluded
  const crPostTopY =
    CROSSROADS_SIGNPOST_LAYOUT.postCenterY + CROSSROADS_SIGNPOST_LAYOUT.postHeight * 0.5;
  const crBoardBottomY =
    CROSSROADS_SIGNPOST_LAYOUT.boardCenterY - CROSSROADS_SIGNPOST_LAYOUT.boardHeight * 0.5;
  assert.ok(
    crPostTopY <= crBoardBottomY + 1e-6,
    `Crossroads post top (${crPostTopY}) must stop at/below board bottom (${crBoardBottomY}) so no wood clips text`
  );
  assert.ok(
    CROSSROADS_SIGNPOST_LAYOUT.textOffsetZ > CROSSROADS_SIGNPOST_LAYOUT.boardDepth * 0.5,
    'Crossroads front/back text planes must sit cleanly proud of backing board surface'
  );
  assert.ok(
    CROSSROADS_SIGNPOST_LAYOUT.boardCenterY <= PLAYER_EYE_HEIGHT + 0.40,
    'Crossroads signpost center stays at comfortable reading height near the lowered player eye height'
  );

  // Town entrance and central plaza signposts: posts stay strictly behind backing boards while text sits forward
  for (const [name, cfg] of Object.entries(TOWN_SIGNPOST_LAYOUT)) {
    const postMaxZ = cfg.postCenterZ + cfg.postDepth * 0.5;
    const boardBackZ = -cfg.boardDepth * 0.5;
    assert.ok(
      postMaxZ <= boardBackZ + 1e-6,
      `${name} town signpost post maxZ (${postMaxZ}) must stay behind backing board (${boardBackZ})`
    );
    assert.ok(
      cfg.textOffsetZ > cfg.boardDepth * 0.5,
      `${name} town signpost text plane (${cfg.textOffsetZ}) must sit in front of backing board (${cfg.boardDepth * 0.5})`
    );
    assert.ok(
      cfg.boardCenterY <= PLAYER_EYE_HEIGHT + 0.40,
      `${name} town signpost center (${cfg.boardCenterY}) stays at comfortable reading height near player eye height (${PLAYER_EYE_HEIGHT})`
    );
  }
});

test('world animal sounds respect 3D proximity, water/night context (frogs & bats), Shift startle, and anti-spam guards', () => {
  // 1. Spatial attenuation & stereo panning
  const frogMax = computeWorldAnimalMaxDistance('frog');
  const nearFrog = computeAnimalSoundSpatialParams({
    animalX: 4,
    animalY: 0,
    animalZ: 0,
    listenerX: 0,
    listenerY: 0,
    listenerZ: 0,
    listenerFwdX: 0,
    listenerFwdZ: -1,
    maxDistance: frogMax,
    indoors: false,
  });
  const farFrog = computeAnimalSoundSpatialParams({
    animalX: 28,
    animalY: 0,
    animalZ: 0,
    listenerX: 0,
    listenerY: 0,
    listenerZ: 0,
    listenerFwdX: 0,
    listenerFwdZ: -1,
    maxDistance: frogMax,
    indoors: false,
  });
  const outOfRangeFrog = computeAnimalSoundSpatialParams({
    animalX: frogMax + 5,
    animalY: 0,
    animalZ: 0,
    listenerX: 0,
    listenerY: 0,
    listenerZ: 0,
    listenerFwdX: 0,
    listenerFwdZ: -1,
    maxDistance: frogMax,
    indoors: false,
  });
  const indoorFrog = computeAnimalSoundSpatialParams({
    animalX: 4,
    animalY: 0,
    animalZ: 0,
    listenerX: 0,
    listenerY: 0,
    listenerZ: 0,
    listenerFwdX: 0,
    listenerFwdZ: -1,
    maxDistance: frogMax,
    indoors: true,
  });
  assert.equal(nearFrog.audible, true);
  assert.equal(farFrog.audible, true);
  assert.ok(nearFrog.gainScale > farFrog.gainScale);
  assert.ok(nearFrog.stereoPan > 0.9);
  assert.equal(outOfRangeFrog.audible, false);
  assert.equal(outOfRangeFrog.gainScale, 0);
  assert.ok(indoorFrog.gainScale < nearFrog.gainScale * 0.35);

  // 2. Context-driven vocalization cadence: frogs croak faster near water & at dusk/night
  const dryDayFrog = computeFaunaVocalizationIntervalSec({
    species: 'frog',
    waterEdgeDist: 16,
    insideWater: false,
    nightFactor: 0,
    isScared: false,
  });
  const pondNightFrog = computeFaunaVocalizationIntervalSec({
    species: 'frog',
    waterEdgeDist: 1.5,
    insideWater: false,
    nightFactor: 0.9,
    isScared: false,
  });
  assert.ok(pondNightFrog < dryDayFrog * 0.45);

  // Bats stay silent in bright midday and become active at dusk/night
  assert.equal(
    computeFaunaVocalizationIntervalSec({
      species: 'bat',
      waterEdgeDist: 10,
      insideWater: false,
      nightFactor: 0,
      isScared: false,
    }),
    Infinity
  );
  assert.ok(
    Number.isFinite(
      computeFaunaVocalizationIntervalSec({
        species: 'bat',
        waterEdgeDist: 10,
        insideWater: false,
        nightFactor: 0.85,
        isScared: false,
      })
    )
  );

  // 3. Scheduler emits at most 1 vocalization per tick, sets cooldown, and Shift sprint startles nearby wildlife safely
  const lakeFrog: FaunaVocalTarget = {
    id: 'frog-pond-1',
    kind: 'frog',
    captured: false,
    scaredTimer: 0,
    soundCooldown: 0,
    fleeDirX: 0,
    fleeDirZ: 0,
    interactable: { x: FOREST_LAKES[0].x + FOREST_LAKES[0].radius + 1.2, y: 0.2, z: FOREST_LAKES[0].z },
  };
  const distantOwl: FaunaVocalTarget = {
    id: 'owl-far',
    kind: 'owl',
    captured: false,
    scaredTimer: 0,
    soundCooldown: 0,
    fleeDirX: 0,
    fleeDirZ: 0,
    interactable: { x: 400, y: 3, z: 400 },
  };
  const ev = stepForestFaunaSounds([lakeFrog, distantOwl], {
    playerX: lakeFrog.interactable.x - 3,
    playerY: 1.6,
    playerZ: lakeFrog.interactable.z,
    fwdX: 1,
    fwdZ: 0,
    nightFactor: 0.9,
    indoors: false,
    dt: 0.1,
    rand: () => 0.5,
  });
  assert.ok(ev !== null);
  assert.equal(ev?.id, 'frog-pond-1');
  assert.equal(ev?.waterNear, true);
  assert.ok(lakeFrog.soundCooldown >= 1.8);

  // Immediate next frame stays silent (anti-spam)
  const evNext = stepForestFaunaSounds([lakeFrog, distantOwl], {
    playerX: lakeFrog.interactable.x - 3,
    playerY: 1.6,
    playerZ: lakeFrog.interactable.z,
    fwdX: 1,
    fwdZ: 0,
    nightFactor: 0.9,
    indoors: false,
    dt: 0.016,
  });
  assert.equal(evNext, null);

  // Shift sprint startle affects close wildlife once without re-triggering while scared
  lakeFrog.soundCooldown = 0;
  const startled = scareFaunaOnSprint([lakeFrog, distantOwl], lakeFrog.interactable.x - 2, lakeFrog.interactable.z, 6.2);
  assert.equal(startled.length, 1);
  assert.equal(startled[0].id, 'frog-pond-1');
  assert.equal(
    scareFaunaOnSprint([lakeFrog], lakeFrog.interactable.x - 2, lakeFrog.interactable.z, 6.2).length,
    0
  );

  // 4. GameAudio safely no-ops before user interaction (zero errors when uninitialized/muted)
  const audio = new GameAudio();
  assert.equal(audio.playFrogCroak3D(0, 0, 0), false);
  assert.equal(audio.playAnimalSound3D('bat', 2, 3, 2), false);
  audio.dispose();
});

test('expanded forest shrubs and tall grass greatly enrich forests while keeping cabin perimeter vegetation strictly untouched', () => {
  const forest = generateFullMapForestLayout();
  const pineRots = forest.treeCoords.map((_, idx) => (idx * 1.37) % (Math.PI * 2));
  const flora = generateTerrestrialFloraLayout({
    treeCoords: forest.treeCoords,
    pineRots,
    twistedCoords: forest.twistedCoords,
    twistedLocalCanopies: [],
  });

  // Forest-wide shrub, tuft, and tall-grass expansion
  assert.ok(flora.commonShrubs.length >= 3600, `Expected dense forest commonShrubs, got ${flora.commonShrubs.length}`);
  assert.ok(flora.forestBroadShrubs.length >= 2000, `Expected forestBroadShrubs, got ${flora.forestBroadShrubs.length}`);
  assert.ok(flora.grassTufts.length >= 6500, `Expected dense forest grassTufts, got ${flora.grassTufts.length}`);
  assert.ok(flora.forestTallGrass.length >= 3000, `Expected forestTallGrass, got ${flora.forestTallGrass.length}`);
  assert.ok(forest.fernCoords.length >= 4500, `Expected expanded forest ferns, got ${forest.fernCoords.length}`);

  // Cabin perimeter (< CABIN_FLORA_PROTECTED_RADIUS) must remain strictly untouched
  const distFromCabin = (x: number, z: number) => Math.hypot(x - CABIN_CENTER.x, z - CABIN_CENTER.z);
  const cabinCommonShrubs = flora.commonShrubs.filter((s) => distFromCabin(s.x, s.z) < CABIN_FLORA_PROTECTED_RADIUS);
  const cabinBroadShrubs = flora.forestBroadShrubs.filter((s) => distFromCabin(s.x, s.z) < CABIN_FLORA_PROTECTED_RADIUS);
  const cabinGrassTufts = flora.grassTufts.filter((g) => distFromCabin(g.x, g.z) < CABIN_FLORA_PROTECTED_RADIUS);
  const cabinTallGrass = flora.forestTallGrass.filter((g) => distFromCabin(g.x, g.z) < CABIN_FLORA_PROTECTED_RADIUS);
  const cabinFerns = forest.fernCoords.filter((f) => distFromCabin(f.x, f.z) < CABIN_FLORA_PROTECTED_RADIUS);

  assert.equal(cabinBroadShrubs.length, 0, 'No forestBroadShrubs may enter cabin protected radius');
  assert.equal(cabinTallGrass.length, 0, 'No forestTallGrass may enter cabin protected radius');
  assert.ok(cabinCommonShrubs.length <= 120, `Cabin shrubs should remain bounded, got ${cabinCommonShrubs.length}`);
  assert.ok(cabinGrassTufts.length <= 360, `Cabin grass tufts should remain bounded, got ${cabinGrassTufts.length}`);
  assert.ok(cabinFerns.length <= 210, `Cabin ferns should remain bounded, got ${cabinFerns.length}`);
});

test('road crossroads signposts are removed from roads while signpost face & translation helpers stay consistent', () => {
  assert.equal(ROUTE_CROSSROADS.length, 0);

  // Verify double-sided direction helper & PT/EN signpost translation tables remain consistent
  const sampleSign = {
    id: 'sign-crossroads',
    x: -2.4,
    z: 30.2,
    rotY: 0.28,
    lines: ["<- ESPELHO D'AGUA", '^ RAIZ SALGUEIRO', '-> CLARABOIA COGUM.'],
    backLines: ['^ CABANA & CAIS', 'v TRILHA P/ 3 CIDADES', '<- CLARAB. | ESPELHO ->'],
  };

  assert.equal(resolveCrossroadsSignSideForViewer(sampleSign, 0, 14), 'outbound');
  assert.equal(resolveCrossroadsSignSideForViewer(sampleSign, 0, 46), 'return');

  const ptOut = getSignpostLines(sampleSign.id, 'pt-BR', sampleSign.lines, 'outbound');
  const enOut = getSignpostLines(sampleSign.id, 'en', sampleSign.lines, 'outbound');
  const ptRet = getSignpostLines(sampleSign.id, 'pt-BR', sampleSign.backLines, 'return');
  const enRet = getSignpostLines(sampleSign.id, 'en', sampleSign.backLines, 'return');

  assert.ok(ptOut.some((l) => l.startsWith('<-') && l.includes('ESPELHO')));
  assert.ok(enOut.some((l) => l.startsWith('<-') && l.includes('MIRROR')));
  assert.ok(ptRet[0].startsWith('^') && ptRet[0].includes('CABANA'));
  assert.ok(enRet[0].startsWith('^') && enRet[0].includes('CABIN'));
  assert.notDeepEqual(ptRet, ptOut);
  assert.notDeepEqual(enRet, enOut);
});

test('morning reset regenerates unlocked empty signature yard beds while keeping planted seedlings and locked beds intact', () => {
  const beds = createInitialGardenBeds();
  // Unlock bed-cinza (index 2) and bed-livre (index 3), keeping bed-campo & bed-agua locked
  assert.equal(purchaseGardenBedUnlock(beds, 'bed-cinza', 500).ok, true);
  assert.equal(purchaseGardenBedUnlock(beds, 'bed-livre', 500).ok, true);

  // Harvest bed-orvalho so it becomes empty, and plant a seedling in bed-vidro
  assert.equal(harvestGardenBed(beds[0]).ok, true);
  assert.equal(harvestGardenBed(beds[1]).ok, true);
  assert.equal(plantSeedInBed(beds[1], 'flor_orvalho').ok, true);

  const regenCount = regenerateEmptySignatureGardenBeds(beds);
  assert.equal(regenCount, 2);

  assert.equal(beds[0].stage, 'ready');
  assert.equal(beds[0].ingredientId, 'flor_orvalho');
  assert.equal(beds[2].stage, 'ready');
  assert.equal(beds[2].ingredientId, 'folha_cinza');
  // Planted seedling bed remains untouched for normal multi-day growth
  assert.equal(beds[1].stage, 'planted_dry');
  assert.equal(beds[1].ingredientId, 'flor_orvalho');
  // Unlocked extra bed stays empty when unplanted; locked beds 5 & 6 stay locked
  assert.equal(beds[3].stage, 'empty');
  assert.equal(beds[3].ingredientId, null);
  assert.equal(isGardenBedUnlocked(beds[4]), false);
  assert.equal(isGardenBedUnlocked(beds[5]), false);
});

test('morning reset defaults ensure closed cabin door collider, open morning windows, morning audio profile, and unequipped raincoat', () => {
  // Cabin door starts closed with solid collider active
  const doorPhys = createCabinDoorAndKeychainPhysics(false);
  const doorCollider = createCabinDoorCollider();
  syncCabinDoorCollider(doorCollider, doorPhys.openProgress);
  assert.equal(doorPhys.isOpen, false);
  assert.equal(doorPhys.openProgress, 0);
  assert.ok(doorCollider.maxY > 2.0, 'Closed cabin door must maintain solid collider height');

  // Windows at START_HOUR with 0 rain have daytime bounce light and beam enabled when open
  const morningWin = computeCabinWindowAppearance(START_HOUR, 0, true, 0);
  const nightWin = computeCabinWindowAppearance(23.5, 0.8, false, 0);
  assert.ok(morningWin.bounceIntensity > nightWin.bounceIntensity);
  assert.ok(morningWin.beamOpacity > 0.05);

  // Morning atmosphere has clear daylight and zero night fog factor
  const morningAtmo = computeAtmosphere(START_HOUR);
  assert.equal(computeNightBlueFogFactor(START_HOUR), 0);
  assert.ok(morningAtmo.sunIntensity > 0.7);
  assert.equal(morningAtmo.starAlpha, 0);

  // Day nature audio profile is active at START_HOUR, night ambience is off
  const dayAudio = computeDayNatureAudioProfile(0, true);
  const nightAmbience = computeNightAmbienceProfile(0, true);
  assert.equal(dayAudio.active, true);
  assert.equal(nightAmbience.nightEventRate, 0);

  // GameAudio.resetDayAmbienceState safely runs without throwing when uninitialized
  const audio = new GameAudio();
  audio.resetDayAmbienceState();
  audio.dispose();

  // Raincoat persists owned state while unequipped (HUD [V] badge hides when wearingRaincoat === false)
  const mem = new Map<string, string>();
  const storage: StorageLike = {
    getItem: (k) => mem.get(k) ?? null,
    setItem: (k, v) => {
      mem.set(k, v);
    },
  };
  savePersistedRaincoatState(true, false, storage);
  assert.deepEqual(loadPersistedRaincoatState(storage), {
    hasRaincoat: true,
    wearingRaincoat: false,
  });
});

test('confirmation dialog copy clearly distinguishes Restart Day and New Shift in PT-BR and EN', () => {
  const ptRestart = getConfirmActionCopy('restart_day', 'pt-BR', 3);
  const enRestart = getConfirmActionCopy('restart_day', 'en', 3);
  const ptNew = getConfirmActionCopy('new_shift', 'pt-BR', 4);
  const enNew = getConfirmActionCopy('new_shift', 'en', 4);

  assert.match(ptRestart.title, /Reiniciar Dia/);
  assert.match(ptRestart.message, /Dia 3/);
  assert.match(enRestart.title, /Restart Day/);
  assert.match(enRestart.message, /Day 3/);

  assert.match(ptNew.title, /Novo Turno/);
  assert.match(ptNew.message, /Dia 4/);
  assert.match(enNew.title, /New Shift/);
  assert.match(enNew.message, /Day 4/);

  assert.notEqual(ptRestart.message, ptNew.message);
  assert.notEqual(enRestart.message, enNew.message);
});

test('tutorial steps never include explicit [E] key prompts in Portuguese or English', () => {
  const deliveries = createOrdersForDay(1, 1);
  const order = deliveries[0];
  const baseHud = {
    completedDeliveriesCount: 0,
    deliveries,
    activeContractOrderId: null as string | null,
    hourFloat: 13.5,
    hasBestiaryKit: true,
    hasRaincoat: false,
    wearingRaincoat: false,
    ingredients: createEmptyIngredients(),
    craftedPotions: createEmptyPotions(),
    shelfPotions: createEmptyPotions(),
    cauldronIngredients: [] as IngredientId[],
    packingBenchPotionId: null as PotionId | null,
    equippedIngredientId: null as IngredientId | null,
    equippedPotionId: null as PotionId | null,
    holdingEmptyFlask: false,
    packedBoxes: createEmptyPackedBoxes(),
    isCarryingBox: false,
    isMounted: false,
    playerX: 0,
    playerZ: 0,
  };

  const states = [
    { ...baseHud, hasBestiaryKit: false, hasRecipeBook: false },
    { ...baseHud, hasBestiaryKit: true, hasRecipeBook: false },
    { ...baseHud, hasBestiaryKit: false, hasRecipeBook: true },
    { ...baseHud, hasRecipeBook: true },
    { ...baseHud, ingredients: { ...createEmptyIngredients(), flor_orvalho: 1, cogumelo_vidro: 1 } },
    { ...baseHud, hourFloat: 19.2 },
    { ...baseHud, hourFloat: 19.2, activeContractOrderId: order.id },
    {
      ...baseHud,
      hourFloat: 19.2,
      activeContractOrderId: order.id,
      ingredients: { ...createEmptyIngredients(), flor_orvalho: 1, cogumelo_vidro: 1 },
    },
    {
      ...baseHud,
      hourFloat: 19.2,
      activeContractOrderId: order.id,
      ingredients: { ...createEmptyIngredients(), flor_orvalho: 1, cogumelo_vidro: 1 },
      equippedIngredientId: 'flor_orvalho' as IngredientId,
    },
    {
      ...baseHud,
      hourFloat: 19.2,
      activeContractOrderId: order.id,
      cauldronIngredients: ['flor_orvalho', 'folha_cinza'] as IngredientId[],
    },
    {
      ...baseHud,
      hourFloat: 19.2,
      activeContractOrderId: order.id,
      cauldronIngredients: ['flor_orvalho', 'cogumelo_vidro'] as IngredientId[],
    },
    {
      ...baseHud,
      hourFloat: 19.2,
      activeContractOrderId: order.id,
      cauldronIngredients: ['flor_orvalho', 'cogumelo_vidro'] as IngredientId[],
      holdingEmptyFlask: true,
    },
    {
      ...baseHud,
      hourFloat: 19.2,
      activeContractOrderId: order.id,
      shelfPotions: { ...createEmptyPotions(), elixir_orvalho: 1 },
    },
    {
      ...baseHud,
      hourFloat: 19.2,
      activeContractOrderId: order.id,
      craftedPotions: { ...createEmptyPotions(), elixir_orvalho: 1 },
    },
    {
      ...baseHud,
      hourFloat: 19.2,
      activeContractOrderId: order.id,
      craftedPotions: { ...createEmptyPotions(), elixir_orvalho: 1 },
      equippedPotionId: 'elixir_orvalho' as PotionId,
    },
    {
      ...baseHud,
      hourFloat: 19.2,
      activeContractOrderId: order.id,
      packingBenchPotionId: 'elixir_orvalho' as PotionId,
    },
    {
      ...baseHud,
      hourFloat: 19.2,
      activeContractOrderId: order.id,
      packedBoxes: { ...createEmptyPackedBoxes(), [order.townId]: 1 },
    },
    {
      ...baseHud,
      hourFloat: 19.2,
      activeContractOrderId: order.id,
      packedBoxes: { ...createEmptyPackedBoxes(), [order.townId]: 1 },
      hasRaincoat: true,
    },
    {
      ...baseHud,
      hourFloat: 19.2,
      activeContractOrderId: order.id,
      packedBoxes: { ...createEmptyPackedBoxes(), [order.townId]: 1 },
      hasRaincoat: true,
      wearingRaincoat: true,
    },
    {
      ...baseHud,
      hourFloat: 19.2,
      activeContractOrderId: order.id,
      packedBoxes: { ...createEmptyPackedBoxes(), [order.townId]: 1 },
      hasRaincoat: true,
      wearingRaincoat: true,
      isCarryingBox: true,
    },
    {
      ...baseHud,
      hourFloat: 19.2,
      activeContractOrderId: order.id,
      packedBoxes: { ...createEmptyPackedBoxes(), [order.townId]: 1 },
      hasRaincoat: true,
      wearingRaincoat: true,
      isCarryingBox: true,
      isMounted: true,
    },
    { ...baseHud, completedDeliveriesCount: 1, hourFloat: 20.0, playerX: -80, playerZ: 15 },
    { ...baseHud, completedDeliveriesCount: 1, hourFloat: 20.0, playerX: 0, playerZ: 0 },
  ];

  for (const lang of ['pt-BR', 'en'] as const) {
    for (const st of states) {
      const step = getFirstDeliveryTutorialStep(st, lang);
      assert.ok(step, `Expected tutorial step in ${lang}`);
      assert.equal(step.heading.includes('[E]'), false, `Unexpected [E] in heading: ${step.heading}`);
      assert.equal(
        step.instruction.includes('[E]'),
        false,
        `Unexpected [E] in ${lang} step ${step.stepNumber} (${step.id}): ${step.instruction}`
      );
      assert.equal(
        step.tip.includes('[E]'),
        false,
        `Unexpected [E] in ${lang} step ${step.stepNumber} (${step.id}) tip: ${step.tip}`
      );
    }
  }
});

test('buildAnimalSoundProfile generates species-distinct natural vocalizations with pitch/rhythm variation', () => {
  const allSpecies = [
    'frog',
    'bat',
    'owl',
    'fox',
    'boar',
    'deer',
    'squirrel',
    'rabbit',
    'beetle',
    'night_creature',
  ] as const;

  for (const sp of allSpecies) {
    const p1 = buildAnimalSoundProfile(sp, { rand: () => 0.15 });
    const p2 = buildAnimalSoundProfile(sp, { rand: () => 0.85 });
    assert.equal(p1.species, sp);
    assert.notEqual(
      p1.pitchJitter,
      p2.pitchJitter,
      `${sp} must vary pitch/timbre between calls`
    );
    const totalEvents = p1.syllables.length + p1.wingFlaps.length + p1.clicks.length;
    assert.ok(totalEvents > 0, `${sp} must emit at least one vocal/wing/click event`);
    for (const s of p1.syllables) {
      assert.ok(s.formantLowHz > 0 && s.formantHighHz > s.formantLowHz);
      assert.ok(s.durationSec > 0 && s.gain > 0);
    }
  }

  // Species-characteristic shapes:
  const frog = buildAnimalSoundProfile('frog', { rand: () => 0.2 });
  assert.ok(frog.syllables.length >= 2 && frog.syllables[0].startFreqHz < 160, 'Frog croaks in low register with multi-syllable rib-bit');
  assert.ok(frog.syllables[0].pulseRateHz >= 20, 'Frog croak includes glottal pulse modulation');

  const batScared = buildAnimalSoundProfile('bat', { scared: true, rand: () => 0.4 });
  assert.ok(batScared.wingFlaps.length >= 3, 'Scared bat produces multiple wing-flap rustles');
  assert.ok(batScared.syllables.every((s) => s.startFreqHz > 1800), 'Bat chirps stay in high ultrasonic/squeak band');

  const owl = buildAnimalSoundProfile('owl', { rand: () => 0.3 });
  assert.ok(owl.syllables.length >= 2, 'Owl hoot has multi-note cadence');
  assert.ok(owl.syllables[0].breathMix > 0.3, 'Owl hoot includes soft breathy air mix');

  const boar = buildAnimalSoundProfile('boar', { scared: true, rand: () => 0.5 });
  assert.ok(boar.syllables[0].startFreqHz < 130 && boar.syllables[0].breathMix >= 0.4, 'Boar grunts stay guttural and nasal');

  const beetle = buildAnimalSoundProfile('beetle', { rand: () => 0.5 });
  const beetleScared = buildAnimalSoundProfile('beetle', { scared: true, rand: () => 0.5 });
  assert.ok(beetle.clicks.length >= 3, 'Beetle produces rapid chitinous clicks');
  assert.ok(beetleScared.clicks.length >= 4, 'Scared beetle produces extra chitinous clicks');
});

test('crouching slows player walk speed, disables sprint drain, and lowers collision height cleanly', () => {
  assert.ok(PLAYER_CROUCH_EYE_HEIGHT < PLAYER_EYE_HEIGHT);
  assert.ok(PLAYER_CROUCH_COLLISION_HEIGHT < PLAYER_COLLISION_HEIGHT);
  assert.ok(CROUCH_WALK_SPEED_MULT > 0.3 && CROUCH_WALK_SPEED_MULT < 0.75);

  const colliders = createStaticColliders();
  const makeBody = (): PlayerBodyState => ({
    x: 0,
    y: groundHeightAt(0, 24),
    z: 24,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: 0,
    pitch: 0,
    grounded: true,
    coyoteTimer: 0.1,
    jumpBufferTimer: 0,
    walkDistance: 0,
    isMounted: false,
  });

  const standBody = makeBody();
  const crouchBody = makeBody();
  let standStamina = 100;
  let crouchStamina = 100;

  for (let i = 0; i < 40; i++) {
    standStamina = stepPlayerMovement(
      standBody,
      { forward: 1, strafe: 0, sprint: false, crouching: false, jumpJustPressed: false, jumpHeld: false, ascend: 0 },
      1 / 60,
      colliders,
      standStamina
    ).stamina;
    crouchStamina = stepPlayerMovement(
      crouchBody,
      { forward: 1, strafe: 0, sprint: true, crouching: true, jumpJustPressed: false, jumpHeld: false, ascend: 0 },
      1 / 60,
      colliders,
      crouchStamina
    ).stamina;
  }

  assert.equal(standBody.isCrouching, false);
  assert.equal(crouchBody.isCrouching, true);
  assert.equal(crouchStamina, 100, 'Crouching must override sprint and not drain stamina');
  assert.ok(
    crouchBody.walkDistance < standBody.walkDistance * 0.7,
    `Crouching walk distance (${crouchBody.walkDistance}) should be noticeably shorter than standing (${standBody.walkDistance})`
  );
});

test('fauna stealth detection scares upright approaches at medium range while crouching prevents spooking and emits one-time hint', () => {
  assert.equal(STEALTH_HINT_ANIMAL_SPECIES.has('owl'), true);
  assert.equal(STEALTH_HINT_ANIMAL_SPECIES.has('squirrel'), true);
  assert.equal(STEALTH_HINT_ANIMAL_SPECIES.has('deer'), true);

  assert.ok(getFaunaDetectionRadius('owl', true, false) < 1.5);
  assert.ok(getFaunaDetectionRadius('owl', false, false) >= 5.0);
  assert.ok(getFaunaDetectionRadius('deer', false, true) > getFaunaDetectionRadius('deer', false, false));

  const makeCritters = (): FaunaVocalTarget[] => [
    {
      id: 'owl-1',
      kind: 'owl',
      captured: false,
      scaredTimer: 0,
      soundCooldown: 0,
      fleeDirX: 0,
      fleeDirZ: 1,
      interactable: { x: 0, y: 1, z: 3.5 },
    },
    {
      id: 'deer-1',
      kind: 'deer',
      captured: false,
      scaredTimer: 0,
      soundCooldown: 0,
      fleeDirX: 0,
      fleeDirZ: 1,
      interactable: { x: 8.5, y: 1, z: 0 },
    },
  ];

  // Crouching at 3.5m from owl does NOT scare it, and detects nearbyHintSpecies
  const crouchCritters = makeCritters();
  const crouchRes = stepFaunaStealthDetection(crouchCritters, {
    playerX: 0,
    playerZ: 0,
    isCrouching: true,
    isSprinting: false,
    isMounted: false,
  });
  assert.equal(crouchRes.startled.length, 0);
  assert.equal(crouchCritters[0].scaredTimer, 0);
  assert.equal(crouchRes.nearbyHintSpecies, 'owl');

  // Standing upright at 3.5m from owl scares it with scareReason = 'approach'
  const standCritters = makeCritters();
  const standRes = stepFaunaStealthDetection(standCritters, {
    playerX: 0,
    playerZ: 0,
    isCrouching: false,
    isSprinting: false,
    isMounted: false,
  });
  assert.equal(standRes.startled.length, 1);
  assert.equal(standRes.startled[0].id, 'owl-1');
  assert.ok(standCritters[0].scaredTimer > 0);
  assert.equal(standCritters[0].scareReason, 'approach');

  // Save serialization preserves stealthAnimalHintShown flag cleanly
  const saved = sanitizeSerializableProgress({
    day: 2,
    stealthAnimalHintShown: true,
  });
  assert.equal(saved?.stealthAnimalHintShown, true);
});

test('delivering an order automatically replenishes the exact bulletin board slot and keeps all 3 slots stocked', () => {
  const initial = createOrdersForDay(1, 1);
  assert.equal(initial.length, 3);
  const target = initial[1];
  target.delivered = true;

  const rep = replenishDeliveredOrderSlot(initial, target.id, 4, () => 0.6, 2);
  assert.equal(rep.deliveries.length, 3);
  assert.equal(rep.deliveries[0].id, initial[0].id);
  assert.equal(rep.deliveries[2].id, initial[2].id);
  assert.equal(rep.deliveries[1].id, rep.newOrder.id);
  assert.equal(rep.deliveries[1].delivered, false);
  assert.equal(rep.deliveries[1].orderNumber, 4);
  assert.equal(rep.nextOrderSequence, 5);
  assert.ok(TOWN_IDS.includes(rep.newOrder.townId));

  // If multiple slots are missing or delivered, ensureOrderBoardSlotsFilled refills up to 3 open orders
  const sparse = [initial[0]];
  const filled = ensureOrderBoardSlotsFilled(sparse, 10, () => 0.25, 3);
  assert.equal(filled.deliveries.length, 3);
  assert.equal(filled.deliveries[0].id, initial[0].id);
  assert.equal(filled.deliveries[1].delivered, false);
  assert.equal(filled.deliveries[2].delivered, false);
  assert.equal(filled.nextOrderSequence, 12);
});

test('frog vocal audio uses two-stage throat air inflation plus AM/FM resonant croak and syncs 3D vocal sac animation across all 3 phases', () => {
  const frogCalm = buildAnimalSoundProfile('frog', { pitchJitter: 0.96, rand: () => 0.35 });
  assert.ok(frogCalm.airInflations && frogCalm.airInflations.length >= 1, 'Frog has pre-croak throat inflation stage');
  const preInf = frogCalm.airInflations[0];
  assert.equal(preInf.offsetSec, 0);
  assert.ok(preInf.endFreqHz > preInf.startFreqHz, 'Air inflation rises in pitch as throat sac fills');
  assert.ok(preInf.filterEndHz > preInf.filterStartHz, 'Air inflation filter opens subtly with elastic membrane tension');

  assert.ok(frogCalm.syllables.length >= 2, 'Calm frog emits double/triple croak');
  const s0 = frogCalm.syllables[0];
  assert.ok(s0.offsetSec > preInf.durationSec, 'Croak syllable begins after throat air inflation');
  assert.ok(s0.pulseRateHz >= 25 && s0.pulseRateHz <= 45, 'Croak AM/FM modulation stays in 25–45 Hz band');
  assert.ok((s0.bandpassCenterHz ?? 0) >= 300 && (s0.bandpassCenterHz ?? 0) <= 650, 'Resonant bandpass sits in 300–650 Hz');
  assert.ok(s0.endFreqHz < s0.peakFreqHz, 'Each croak syllable drops downward in pitch ("cró-ac")');

  const frogLow = buildAnimalSoundProfile('frog', { pitchJitter: 0.85, rand: () => 0.5 });
  const frogHigh = buildAnimalSoundProfile('frog', { pitchJitter: 1.15, rand: () => 0.5 });
  assert.ok(frogHigh.syllables[0].startFreqHz > frogLow.syllables[0].startFreqHz, 'Individuals vary naturally in vocal pitch');

  // 3-phase 3D vocal sac sync evaluation
  const timeline = buildFrogVocalSyncTimeline(frogCalm);
  const atStart = evaluateFrogVocalSacScale(timeline, 0.01);
  const atPeakInflate = evaluateFrogVocalSacScale(timeline, preInf.durationSec * 0.95);
  assert.equal(atStart.active, true);
  assert.equal(atPeakInflate.active, true);
  assert.ok(atPeakInflate.y > atStart.y && atPeakInflate.z > atStart.z, 'Phase 1 expands vocal sac smoothly while throat fills with air');

  const croakSamples: number[] = [];
  for (let k = 0; k < 6; k++) {
    const t = s0.offsetSec + s0.durationSec * (0.15 + k * 0.13);
    croakSamples.push(evaluateFrogVocalSacScale(timeline, t).z);
  }
  const hasOscillation = Math.max(...croakSamples) - Math.min(...croakSamples) > 0.05;
  assert.ok(hasOscillation, 'Phase 2 vibrates/pulses vocal sac synchronously during croak syllable');

  const tailTime = timeline.totalDurationSec - 0.04;
  const deflating = evaluateFrogVocalSacScale(timeline, tailTime);
  assert.equal(deflating.active, true);
  assert.ok(deflating.y < atPeakInflate.y, 'Phase 3 deflates smoothly toward resting throat size');

  const finished = evaluateFrogVocalSacScale(timeline, timeline.totalDurationSec + 0.05);
  assert.equal(finished.active, false);

  const mockRig = { kind: 'frog' as const, vocalTimeline: null as ReturnType<typeof buildFrogVocalSyncTimeline> | null, vocalAnimElapsed: 5 };
  triggerFrogVocalSacSync(mockRig, frogCalm);
  assert.ok(mockRig.vocalTimeline !== null);
  assert.equal(mockRig.vocalAnimElapsed, 0);

  // Collecting any species safely invokes species-specific audio without throwing in Node
  const audio = new GameAudio();
  audio.setMuted(true);
  assert.equal(audio.playAnimalCollectSound('owl', 1, 2, 3), false);
  assert.equal(audio.playAnimalCollectSound('frog', 4, 0, 5), false);
});

test('botanical harvest audio distinguishes plant leaf+soil uprooting from berry bush/twig rustling with organic pitch/filter variation', () => {
  const plantA = buildBotanicalHarvestSoundProfile('plant', { rand: () => 0.18 });
  const plantB = buildBotanicalHarvestSoundProfile('plant', { rand: () => 0.82 });
  assert.equal(plantA.kind, 'plant');
  assert.ok(plantA.leafBrushes.length >= 2, 'Plant harvest includes green leaf/stem friction sweeps');
  assert.ok(plantA.soilGrains.length >= 3, 'Plant harvest includes granular disturbed dirt bursts');
  assert.ok(plantA.rootThud !== null, 'Plant harvest includes earthy root pull');
  assert.notEqual(plantA.pitchJitter, plantB.pitchJitter, 'Plant pitch varies across harvests');
  assert.notEqual(plantA.filterJitter, plantB.filterJitter, 'Plant filter resonance varies across harvests');

  const berryA = buildBotanicalHarvestSoundProfile('berry', { rand: () => 0.2 });
  const berryB = buildBotanicalHarvestSoundProfile('berry', { rand: () => 0.85 });
  assert.equal(berryA.kind, 'berry');
  assert.ok(berryA.leafBrushes.length >= 3, 'Berry harvest uses rapid multi-layered bush foliage rustles');
  assert.ok(
    berryA.leafBrushes.every((b) => (b.flutterHz ?? 0) > 12),
    'Berry foliage layers vibrate rapidly as berries are plucked'
  );
  assert.ok(berryA.twigSnaps.length >= 2, 'Berry harvest includes light twig snaps');
  assert.equal(berryA.soilGrains.length, 0, 'Berry harvest omits heavy uprooted dirt grains');
  assert.equal(berryA.rootThud, null, 'Berry harvest omits heavy root-in-earth thud');
  assert.notEqual(berryA.pitchJitter, berryB.pitchJitter, 'Berry pitch varies per harvest');
  assert.notEqual(berryA.durationScale, berryB.durationScale, 'Berry duration varies subtly per harvest');

  const audio = new GameAudio();
  audio.setMuted(true);
  assert.doesNotThrow(() => {
    audio.playPlantHarvest();
    audio.playBerryHarvest();
    audio.playBerryCollect('swift');
  });
});

test('frogs rest cleanly above sloped terrain and inflate vocal sac forward/sideways with upward lift', () => {
  const flatGround = () => 2.5;
  const flatY = resolveFrogSupportSurfaceY(10, 12, 1, flatGround);
  assert.ok(
    Math.abs(flatY - (2.5 + FROG_GROUND_CLEARANCE)) < 1e-6,
    'On flat ground frog rests exact ground clearance above terrain'
  );

  // Sloped bank where one paw corner is higher than the center
  const slopedBank = (x: number, z: number) => (x > 10.1 ? 3.2 : z < 11.9 ? 2.9 : 2.5);
  const slopedY = resolveFrogSupportSurfaceY(10, 12, 1, slopedBank);
  assert.ok(
    slopedY >= 3.2 + FROG_GROUND_CLEARANCE - 1e-6,
    'Sloped terrain raises frog pivot so no paw sinks below the highest footprint corner'
  );

  const frogVocal = buildAnimalSoundProfile('frog', { rand: () => 0.45 });
  const preInfDur = frogVocal.airInflations?.[0]?.durationSec ?? 0.25;
  const timeline = buildFrogVocalSyncTimeline(frogVocal);
  const peak = evaluateFrogVocalSacScale(timeline, preInfDur * 0.96);
  assert.equal(peak.active, true);
  assert.ok(peak.bodyLiftY > 0.03, 'Vocal sac inflation lifts frog body slightly above ground');
  assert.ok(peak.headPitchOffset < -0.05, 'Vocal sac inflation tilts head slightly upward');
  assert.ok(
    peak.z - 0.72 > peak.y - 0.48 && peak.x - 0.72 > peak.y - 0.48,
    'Vocal sac expands primarily forward and sideways instead of downward into the floor'
  );
});

test('daytime glowing fireflies appear around forest flowers by day and fade at deep night', () => {
  assert.equal(computeDayFlowerFireflyVisibility(0, 0), 1);
  assert.ok(computeDayFlowerFireflyVisibility(0.25, 0) > 0.9);
  assert.equal(computeDayFlowerFireflyVisibility(1, 0), 0);
  assert.ok(
    computeDayFlowerFireflyVisibility(0, 0.9) < computeDayFlowerFireflyVisibility(0, 0),
    'Heavy rain dims daytime flower fireflies without disappearing completely'
  );

  const particles = generateDayFlowerFireflyParticles({
    flowerAnchors: [
      { x: -16.5, z: 34.0, scale: 1.1 },
      { x: 38.0, z: 112.0, scale: 1.0 },
    ],
    groundHeightAt: (x) => (x < 0 ? 1.5 : 2.2),
    maxParticles: 24,
    rand: () => 0.42,
  });
  assert.ok(particles.length >= 4);
  for (const p of particles) {
    const baseY = p.anchorX < 0 ? 1.5 : 2.2;
    assert.ok(p.anchorY > baseY + 0.35, 'Particles hover visibly above flower blossoms');
    assert.ok(p.orbitRadius > 0.15 && Math.abs(p.orbitSpeed) > 0.3, 'Particles orbit around flowers');
  }
});

test('unified two-step book toggle equips closed book in hand on 1st press, opens on 2nd press, and closes back to hand on 3rd press', () => {
  // 1st press while unheld or holding another item -> equip closed book in hand
  assert.equal(resolveTwoStepBookToggle(false, 'closed'), 'equip');
  assert.equal(resolveTwoStepBookToggle(false, 'open'), 'equip');
  assert.equal(resolveTwoStepBookToggle(false, 'closing'), 'equip');

  // 2nd press while already holding closed book in hand -> open book
  assert.equal(resolveTwoStepBookToggle(true, 'closed'), 'open');
  assert.equal(resolveTwoStepBookToggle(true, 'closing'), 'open');

  // 3rd press while open or opening -> close cover back to hand
  assert.equal(resolveTwoStepBookToggle(true, 'opening'), 'close_to_hand');
  assert.equal(resolveTwoStepBookToggle(true, 'open'), 'close_to_hand');
});

test('recipe book covers all recipes and ingredients with index categories, raycast jumps, discovery masking, and PT/EN localization', () => {
  assert.equal(RECIPE_BOOK_ENTRIES.length, 38);
  assert.equal(RECIPE_BOOK_TOTAL_SPREADS, 39);
  assert.equal(clampRecipeBookSpread(-5), 0);
  assert.equal(clampRecipeBookSpread(999), 38);
  assert.equal(getRecipeBookEntryForSpread(0), null);

  // Entries are numbered sequentially 1..38 across all 4 categories
  const numbers = RECIPE_BOOK_ENTRIES.map((e) => e.number);
  assert.deepEqual(
    numbers,
    Array.from({ length: 38 }, (_, idx) => idx + 1)
  );
  assert.deepEqual(
    RECIPE_BOOK_CATEGORIES.map((c) => c.id),
    ['deliveries', 'complex', 'field', 'ingredients']
  );

  // Index rows & 3D UV click resolution jump cleanly into each category first spread
  const indexRows = getRecipeBookCategoryIndexRows([], []);
  assert.equal(indexRows.length, 4);
  for (const row of indexRows) {
    assert.ok(row.totalCount > 0);
    assert.equal(row.discoveredCount, 0);
    assert.ok(row.startSpread >= 1 && row.startSpread <= 38);
  }
  assert.equal(resolveRecipeIndexCategoryClick(0.26), indexRows[0].startSpread);
  assert.equal(resolveRecipeIndexCategoryClick(0.42), indexRows[1].startSpread);
  assert.equal(resolveRecipeIndexCategoryClick(0.58), indexRows[2].startSpread);
  assert.equal(resolveRecipeIndexCategoryClick(0.74), indexRows[3].startSpread);
  assert.equal(resolveRecipeIndexCategoryClick(0.1), null);

  // Undiscovered recipe hides title and uses mystery copy in both languages
  const firstRecipe = getRecipeBookEntryForSpread(1)!;
  assert.equal(firstRecipe.kind, 'recipe');
  const unknownPt = getRecipeBookEntryCopy(firstRecipe, [], [], 'pt-BR');
  const unknownEn = getRecipeBookEntryCopy(firstRecipe, [], [], 'en');
  assert.equal(unknownPt.isDiscovered, false);
  assert.equal(unknownPt.title, '???');
  assert.equal(unknownEn.title, '???');
  assert.notEqual(unknownPt.loreText, unknownEn.loreText);

  // Discovered recipe shows localized title, ingredients, and effect/tip
  const knownPt = getRecipeBookEntryCopy(
    firstRecipe,
    ['flor_orvalho', 'cogumelo_vidro'],
    ['elixir_orvalho'],
    'pt-BR'
  );
  const knownEn = getRecipeBookEntryCopy(
    firstRecipe,
    ['flor_orvalho', 'cogumelo_vidro'],
    ['elixir_orvalho'],
    'en'
  );
  assert.equal(knownPt.isDiscovered, true);
  assert.equal(knownEn.isDiscovered, true);
  assert.notEqual(knownPt.title, '???');
  assert.notEqual(knownEn.title, '???');
  assert.notEqual(knownPt.title, knownEn.title);
  assert.equal(knownPt.formulaParts.length, 2);
  assert.equal(knownEn.formulaParts.length, 2);
  assert.ok(knownPt.formulaParts.every((p) => p.discovered && p.label !== '???'));
  assert.ok(knownPt.highlightText.length > 5 && knownEn.highlightText.length > 5);

  // Ingredient spread masks unknown origin and reveals localized lore when discovered
  const firstIngredientSpread = indexRows[3].startSpread;
  const ingEntry = getRecipeBookEntryForSpread(firstIngredientSpread)!;
  assert.equal(ingEntry.kind, 'ingredient');
  const ingUnknown = getRecipeBookEntryCopy(ingEntry, [], [], 'en');
  assert.equal(ingUnknown.title, '???');
  const ingKnown = getRecipeBookEntryCopy(ingEntry, [ingEntry.id as IngredientId], [], 'en');
  assert.notEqual(ingKnown.title, '???');
  assert.ok(ingKnown.loreText.length > 5);
  assert.ok(ingKnown.highlightText.length > 5);
});

test('suspense audio and dark ambient drone stay silent during daytime and activate only at night outdoors', () => {
  // Daytime ambience profile has zero dark drone and zero night event rate
  const dayOutdoors = computeNightAmbienceProfile(0, true);
  assert.equal(dayOutdoors.droneGain, 0);
  assert.equal(dayOutdoors.cricketBedGain, 0);
  assert.equal(dayOutdoors.nightEventRate, 0);

  // Dawn/dusk threshold (nf <= 0.14) still keeps drone at 0
  assert.equal(computeNightAmbienceProfile(0.14, true).droneGain, 0);
  assert.ok(computeNightAmbienceProfile(0.85, true).droneGain > 0.04);

  // Night suspense director never activates when nightFactor is 0 (daytime)
  const daySuspense = computeNightSuspenseProfile({
    nightFactor: 0,
    escalation: 0.4,
    day: 3,
    completedDeliveriesCount: 2,
    inCabin: false,
    inCabinSafeZone: false,
    hasVisibleOrChasingMonster: false,
  });
  assert.equal(daySuspense.active, false);
  assert.equal(daySuspense.gainScale, 0);

  // Night suspense activates outdoors at night outside the cabin safe zone
  const nightSuspense = computeNightSuspenseProfile({
    nightFactor: 0.8,
    escalation: 0.55,
    day: 2,
    completedDeliveriesCount: 1,
    inCabin: false,
    inCabinSafeZone: false,
    hasVisibleOrChasingMonster: false,
  });
  assert.equal(nightSuspense.active, true);
  assert.ok(nightSuspense.gainScale > 0);
});

test('daytime glowing butterflies appear during clear daytime, hide at night or heavy rain, and stay outside cabin bounds', () => {
  assert.equal(computeDayButterflyVisibility(0, 0), 1);
  assert.ok(computeDayButterflyVisibility(0.14, 0) > 0.99);
  assert.equal(computeDayButterflyVisibility(0.7, 0), 0);
  assert.equal(computeDayButterflyVisibility(1, 0), 0);
  assert.equal(computeDayButterflyVisibility(0, 0.9), 0);

  const butterflies = generateDayGlowingButterflies({
    flowerAnchors: [
      { x: 0.5, z: 0.5, scale: 1 }, // inside cabin bounds -> filtered out
      { x: -18, z: 32, scale: 1.1 },
      { x: 26, z: 95, scale: 1.0 },
    ],
    groundHeightAt: (x) => (x < 0 ? 1.4 : 2.1),
    cabinCenter: { x: 0, z: 0 },
    maxButterflies: 24,
    rand: () => 0.35,
  });

  assert.equal(butterflies.length, 2);
  for (const bf of butterflies) {
    assert.ok(Math.abs(bf.anchorX) >= 5.0 || Math.abs(bf.anchorZ) >= 5.0);
    const baseY = bf.anchorX < 0 ? 1.4 : 2.1;
    assert.ok(bf.anchorY > baseY + 0.7);
    assert.ok(bf.flapSpeed >= 9.5);
    assert.ok(bf.scale >= 0.82);
    assert.ok(bf.colorHex > 0 && bf.glowHex > 0);
  }
});

test('Polaroid consumable film enforces 10-shot cap, reloads via cartridges, stocks in shop & backpack, stores on cabin shelf, and persists in saveData', () => {
  // 1. Consumption 10 -> 0 and dry shutter block at 0/10
  let film = POLAROID_FILM_CAPACITY;
  assert.equal(film, 10);
  for (let i = 0; i < 10; i++) {
    const res = consumePolaroidShot(film);
    assert.equal(res.ok, true);
    film = res.nextRemaining;
  }
  assert.equal(film, 0);
  const emptyAttempt = consumePolaroidShot(film);
  assert.equal(emptyAttempt.ok, false);
  assert.equal(emptyAttempt.nextRemaining, 0);

  // 2. Reload validation: empty bag fails, full camera fails, <10 + cartridge succeeds
  const noCart = reloadPolaroidFilmPack(0, 0);
  assert.equal(noCart.ok, false);
  assert.equal(noCart.reason, 'no_cartridges');
  assert.equal(noCart.nextRemaining, 0);
  const alreadyFull = reloadPolaroidFilmPack(10, 2);
  assert.equal(alreadyFull.ok, false);
  assert.equal(alreadyFull.reason, 'full');
  assert.equal(alreadyFull.nextCartridges, 2);
  const reloaded = reloadPolaroidFilmPack(0, 2);
  assert.equal(reloaded.ok, true);
  assert.equal(reloaded.nextRemaining, 10);
  assert.equal(reloaded.nextCartridges, 1);

  // 3. Shop purchase in map_stall respects cost (28) & MAX_POLAROID_FILM_CARTRIDGES cap (6)
  const upgrades = createInitialUpgrades();
  let consumables = createInitialConsumables();
  assert.equal(consumables.polaroidFilmCartridges, 0);
  let coins = 250;
  for (let i = 0; i < MAX_POLAROID_FILM_CARTRIDGES; i++) {
    const buy = purchaseShopOffer('map_stall', 'polaroid_film', coins, upgrades, consumables, undefined, 'pt-BR');
    assert.equal(buy.ok, true);
    coins = buy.barkCoins;
    consumables = buy.consumables;
  }
  assert.equal(coins, 250 - 28 * MAX_POLAROID_FILM_CARTRIDGES);
  assert.equal(consumables.polaroidFilmCartridges, MAX_POLAROID_FILM_CARTRIDGES);
  const overCap = purchaseShopOffer('map_stall', 'polaroid_film', coins, upgrades, consumables, undefined, 'en');
  assert.equal(overCap.ok, false);
  assert.equal(overCap.consumables.polaroidFilmCartridges, MAX_POLAROID_FILM_CARTRIDGES);

  const filmOffer = SHOP_CATALOG.map_stall.offers.find((o) => o.id === 'polaroid_film')!;
  const filmOfferEn = getShopOfferCopy('polaroid_film', 'en', filmOffer);
  assert.notEqual(filmOfferEn.name, filmOffer.name);
  assert.notEqual(filmOfferEn.effectText, filmOffer.effectText);
  assert.equal(localizeShopStatusLabel('Na mochila: 2/6', 'en'), 'In bag: 2/6');

  // 4. Backpack entries show polaroid_film when cartridges > 0 and omit when 0
  const bagWithFilm = buildBackpackInventoryEntries({
    craftedPotions: createEmptyPotions(),
    healingPotions: 0,
    emptyFlasks: 0,
    ingredients: createEmptyIngredients(),
    polaroidFilmCartridges: 2,
    hasWateringCan: false,
    hasBestiaryKit: true,
    hasRaincoat: false,
    wearingRaincoat: false,
  }, 'en');
  const filmEntry = bagWithFilm.find((e) => e.kind === 'polaroid_film');
  assert.ok(filmEntry);
  assert.equal(filmEntry.count, 2);

  const bagWithoutFilm = buildBackpackInventoryEntries({
    craftedPotions: createEmptyPotions(),
    healingPotions: 0,
    emptyFlasks: 0,
    ingredients: createEmptyIngredients(),
    polaroidFilmCartridges: 0,
    hasWateringCan: false,
    hasBestiaryKit: true,
    hasRaincoat: false,
    wearingRaincoat: false,
  }, 'pt-BR');
  assert.equal(bagWithoutFilm.some((e) => e.kind === 'polaroid_film'), false);

  // 5. Cabin shelf stores and takes polaroid_film cleanly alongside potions
  let shelf = createEmptyShelfSlots();
  let potions = { ...createEmptyPotions(), elixir_orvalho: 1 };
  const potPlace = placePotionInShelfSlot(0, 'elixir_orvalho', potions, shelf, 'pt-BR');
  assert.equal(potPlace.ok, true);
  potions = potPlace.craftedPotions;
  shelf = potPlace.shelfSlots;

  let bagCarts = 2;
  const filmPlace = placePolaroidFilmInShelfSlot(4, bagCarts, shelf, 'en');
  assert.equal(filmPlace.ok, true);
  bagCarts = filmPlace.cartridges;
  shelf = filmPlace.shelfSlots;
  assert.equal(bagCarts, 1);
  assert.equal(countShelfPotions(shelf).elixir_orvalho, 1);
  assert.equal(countShelfPolaroidFilms(shelf), 1);

  const blockedTake = takePolaroidFilmFromShelfSlot(4, MAX_POLAROID_FILM_CARTRIDGES, MAX_POLAROID_FILM_CARTRIDGES, shelf, 'en');
  assert.equal(blockedTake.ok, false);
  const filmTake = takePolaroidFilmFromShelfSlot(4, bagCarts, MAX_POLAROID_FILM_CARTRIDGES, shelf, 'en');
  assert.equal(filmTake.ok, true);
  assert.equal(filmTake.cartridges, 2);
  assert.equal(countShelfPolaroidFilms(filmTake.shelfSlots), 0);

  // 6. Save sanitization & Firestore <= 40 top-level keys preserve filmRemaining, cartridges & mixed shelfSlots
  const sanitized = sanitizeSerializableProgress({
    day: 4,
    consumables: { ...createInitialConsumables(), polaroidFilmCartridges: 3 },
    shelfSlots: shelf,
    bestiary: {
      unlocked: true,
      discoveredIds: ['fog_stalker'],
      lastPage: 2,
      filmRemaining: 4,
    },
  });
  assert.ok(sanitized);
  assert.equal(sanitized.consumables.polaroidFilmCartridges, 3);
  assert.equal(sanitized.bestiary?.filmRemaining, 4);
  assert.equal(sanitized.shelfSlots[0], 'elixir_orvalho');
  assert.equal(sanitized.shelfSlots[4], 'polaroid_film');

  const payload = buildFirestoreSavePayload('uid_film_test', sanitized);
  assert.ok(Object.keys(payload.snapshot).length <= 40);
  assert.equal(payload.snapshot.bestiary?.filmRemaining, 4);
  assert.equal(payload.snapshot.consumables.polaroidFilmCartridges, 3);
});

test('plantable biome flowers grow in unlocked beds (dry 3d / watered 2d), 6th bed costs 500 coins, and save migration preserves 4-bed saves', () => {
  const beds = createInitialGardenBeds();
  assert.equal(getUnlockedGardenBedCount(beds), 2);

  // Insufficient coins rejects bed #3 (120 coins)
  const fail3 = purchaseGardenBedUnlock(beds, 'bed-cinza', 90, 'pt-BR');
  assert.equal(fail3.ok, false);
  assert.equal(isGardenBedUnlocked(beds[2]), false);

  // Unlock beds 3..6 sequentially and verify exact 6th bed cost = 500 coins
  const buy3 = purchaseGardenBedUnlock(beds, 'bed-cinza', 200, 'en');
  assert.equal(buy3.ok, true);
  assert.equal(buy3.cost, 120);
  assert.equal(buy3.unlockedNumber, 3);

  const buy4 = purchaseGardenBedUnlock(beds, 'bed-livre', 500, 'en');
  assert.equal(buy4.ok, true);
  assert.equal(buy4.cost, 220);

  const buy5 = purchaseGardenBedUnlock(beds, 'bed-campo', 500, 'en');
  assert.equal(buy5.ok, true);
  assert.equal(buy5.cost, 340);

  const buy6 = purchaseGardenBedUnlock(beds, 'bed-agua', 500, 'pt-BR');
  assert.equal(buy6.ok, true);
  assert.equal(buy6.cost, 500);
  assert.equal(buy6.unlockedNumber, 6);
  assert.equal(buy6.nextBarkCoins, 0);

  // Plant the 3 biome flowers (flor_campo, flor_floresta, flor_agua) across beds 4..6
  assert.equal(plantSeedInBed(beds[3], 'flor_campo', 'pt-BR').ok, true);
  assert.equal(plantSeedInBed(beds[4], 'flor_floresta', 'pt-BR').ok, true);
  assert.equal(plantSeedInBed(beds[5], 'flor_agua', 'pt-BR').ok, true);
  assert.equal(beds[3].stage, 'planted_dry');
  assert.equal(beds[4].stage, 'planted_dry');
  assert.equal(beds[5].stage, 'planted_dry');

  // Water flor_floresta & flor_agua so they mature in 2 days; leave flor_campo dry (3 days)
  assert.equal(waterGardenBed(beds[4], true, 'en').ok, true);
  assert.equal(waterGardenBed(beds[5], true, 'en').ok, true);
  assert.equal(beds[4].stage, 'growing');
  assert.equal(beds[4].nightsRemaining, 2);

  // Advance 1 night: watered have 1 day left, dry has 2 days left
  for (const b of beds) advanceGardenBedNight(b);
  assert.equal(beds[3].stage, 'planted_dry');
  assert.equal(beds[3].nightsRemaining, 2);
  assert.equal(beds[4].stage, 'growing');
  assert.equal(beds[4].nightsRemaining, 1);

  // Advance 2nd night: watered biome flowers mature ready to harvest (+2x)
  for (const b of beds) advanceGardenBedNight(b);
  assert.equal(beds[4].stage, 'ready');
  assert.equal(beds[5].stage, 'ready');
  assert.equal(beds[3].stage, 'planted_dry');
  const hAgua = harvestGardenBed(beds[5], 'en');
  assert.equal(hAgua.ok, true);
  assert.equal(hAgua.ingredientId, 'flor_agua');
  assert.equal(beds[5].stage, 'empty');

  // Advance 3rd night: unwatered flor_campo matures ready
  advanceGardenBedNight(beds[3]);
  assert.equal(beds[3].stage, 'ready');
  const hCampo = harvestGardenBed(beds[3], 'pt-BR');
  assert.equal(hCampo.ok, true);
  assert.equal(hCampo.ingredientId, 'flor_campo');

  // Save migration: legacy 4-bed save keeps beds 0..3 unlocked and adds locked beds 4..5
  const legacySaved = sanitizeSerializableProgress({
    day: 5,
    gardenBeds: [
      { id: 'bed-orvalho', stage: 'ready', ingredientId: 'flor_orvalho', watered: false, nightsRemaining: 0 },
      { id: 'bed-vidro', stage: 'empty', ingredientId: null, watered: false, nightsRemaining: 0 },
      { id: 'bed-cinza', stage: 'ready', ingredientId: 'folha_cinza', watered: false, nightsRemaining: 0 },
      { id: 'bed-livre', stage: 'planted_dry', ingredientId: 'flor_campo', watered: false, nightsRemaining: 2 },
    ],
  });
  assert.ok(legacySaved);
  assert.equal(legacySaved.gardenBeds.length, 6);
  assert.equal(getUnlockedGardenBedCount(legacySaved.gardenBeds), 4);
  assert.equal(legacySaved.gardenBeds[3].ingredientId, 'flor_campo');
  assert.equal(isGardenBedUnlocked(legacySaved.gardenBeds[4]), false);
  assert.equal(isGardenBedUnlocked(legacySaved.gardenBeds[5]), false);
});

test('progressive order difficulty starts near-cabin simple (Days 1-2) and graduates to bat-wing & late brews (Day 4+)', () => {
  // Days 1-2: only simple near-cabin recipes (elixir_orvalho, tonico_nevoa, essencia_cinzas)
  for (const d of [1, 2]) {
    for (let u = 0; u < 10; u++) {
      const order = generateRandomDeliveryOrder(10 + u, () => (u + 0.3) / 11, TOWN_IDS[u % 3], { day: d });
      assert.equal(isComplexPotion(order.potionId), false);
      assert.equal(getOrderRequiredCount(order), 1);
    }
  }

  // Day 3: mid complex recipes can appear, never late bat-wing recipes
  const day3Pids = new Set<PotionId>();
  for (let i = 0; i < 30; i++) {
    day3Pids.add(generateRandomDeliveryOrder(i + 1, () => i / 30, TOWN_IDS[i % 3], { day: 3 }).potionId);
  }
  assert.equal(day3Pids.has('soro_asa_noturna'), false);
  assert.equal(day3Pids.has('orvalho_lunar'), false);
  assert.equal(day3Pids.has('elixir_asa_dourada'), false);

  // Day 4+: sampling across rolls surfaces late bat-wing recipes
  const day4Pids = new Set<PotionId>();
  for (let i = 0; i < 60; i++) {
    day4Pids.add(
      generateRandomDeliveryOrder(i + 1, () => (i * 0.6180339887) % 1, TOWN_IDS[i % 3], { day: 4 }).potionId
    );
  }
  assert.ok(
    day4Pids.has('soro_asa_noturna') ||
      day4Pids.has('orvalho_lunar') ||
      day4Pids.has('elixir_asa_dourada'),
    'Day 4+ orders should unlock new bat-wing complex potions'
  );
});

test('house number plaques sit cleanly beside each door at natural height without aspect distortion', () => {
  // Canvas 440x280 must match PlaneGeometry faceWidth/faceHeight ratio 1:1
  const canvasAspect = 440 / 280;
  const meshAspect = HOUSE_NUMBER_PLAQUE_SIZE.faceWidth / HOUSE_NUMBER_PLAQUE_SIZE.faceHeight;
  assert.ok(Math.abs(canvasAspect - meshAspect) < 1e-6);
  assert.ok(HOUSE_NUMBER_PLAQUE_HEIGHT >= 1.35 && HOUSE_NUMBER_PLAQUE_HEIGHT <= 1.85);

  for (const townId of TOWN_IDS) {
    for (const spot of TOWN_DELIVERY_SPOTS[townId]) {
      const layout = getDeliveryHouseLayout(spot);
      assert.equal(layout.plaqueY, HOUSE_NUMBER_PLAQUE_HEIGHT);
      const halfDoor = layout.doorWidth * 0.5;
      if (layout.facing === 'east' || layout.facing === 'west') {
        const lateral = Math.abs(layout.plaqueZ - layout.doorZ);
        assert.ok(lateral >= halfDoor + 0.35, `Delivery house ${spot.spotId} plaque must sit beside doorway`);
        assert.ok(lateral <= 2.1, `Delivery house ${spot.spotId} plaque must stay on front room wall`);
        const wallDist = Math.abs(layout.plaqueX - layout.doorX);
        assert.ok(wallDist > 0.01 && wallDist < 0.05);
      } else {
        const lateral = Math.abs(layout.plaqueX - layout.doorX);
        assert.ok(lateral >= halfDoor + 0.35);
        assert.ok(lateral <= 2.1);
        const wallDist = Math.abs(layout.plaqueZ - layout.doorZ);
        assert.ok(wallDist > 0.01 && wallDist < 0.05);
      }
    }
  }

  for (const ratio of [0.84, 0.92, 0.88]) {
    for (const door of NEIGHBORHOOD_HOUSE_DOORS) {
      const tf = getNeighborhoodHousePlaqueTransform(door, ratio);
      assert.equal(tf.y, HOUSE_NUMBER_PLAQUE_HEIGHT);
      // Door leaf is 1.1m wide (half=0.55) + lintel (half=0.725); plaque half=0.24 sits well clear beside door
      assert.ok(Math.abs(tf.z - door.doorZ) >= 0.725 + HOUSE_NUMBER_PLAQUE_SIZE.width * 0.5);
      // Flush against wallFaceX
      assert.ok(Math.abs(Math.abs(tf.x - tf.wallFaceX) - 0.024) < 1e-6);
    }
  }
});

test('giant thin road monster never spawns in first 5 nights, towers above trees, and runs both pass & crush cutscenes', () => {
  // Height exceeds max pine height (~14.22m at max 1.58 scale)
  assert.ok(GIANT_MONSTER_HEIGHT_M > 15.0);
  assert.equal(MIN_DAY_FOR_ROAD_GIANT, 6);

  const baseEligibility = {
    isNight: true,
    inCabinSafeZone: false,
    inTownZone: false,
    distanceToRoad: 3.0,
    hasActiveModal: false,
    wakeCutsceneActive: false,
    jumpscareActive: false,
    isBeingDragged: false,
  };

  // Strictly blocked on Nights 1..5
  for (let d = 1; d <= 5; d++) {
    const s = createRoadGiantState();
    assert.equal(canTriggerRoadGiantEncounter(s, { ...baseEligibility, day: d }), false);
  }

  // Unlocked on Night 6+ on road
  const statePass = createRoadGiantState();
  assert.equal(canTriggerRoadGiantEncounter(statePass, { ...baseEligibility, day: 6 }), true);

  startRoadGiantCrossing(statePass, {
    day: 6,
    playerX: 10,
    playerY: 0,
    playerZ: 60,
    playerEyeY: 1.68,
    forwardX: 0,
    forwardZ: 1,
    cameraYaw: Math.PI,
    cameraPitch: 0,
  });
  assert.equal(statePass.phase, 'crossing');
  assert.equal(statePass.showWarning, true);
  assert.equal(statePass.blackoutScreen, false);

  // Branch A: Player stops moving -> pass_cutscene tracks monster and returns normal control
  let enteredPass = false;
  let completedPass = false;
  for (let i = 0; i < 120; i++) {
    const res = stepRoadGiantEncounter(statePass, {
      dt: 0.08,
      playerX: 10,
      playerY: 0,
      playerZ: 60,
      playerEyeY: 1.68,
      playerSpeedHoriz: 0,
      inputMoving: false,
      cameraYaw: Math.PI,
      cameraPitch: 0,
    });
    const phaseNow: string = statePass.phase;
    if (phaseNow === 'pass_cutscene') {
      enteredPass = true;
      assert.equal(res.lockPlayerControl, true);
      assert.equal(res.overrideCamera, true);
    }
    if (res.events.includes('pass_completed')) {
      completedPass = true;
      break;
    }
  }
  assert.equal(enteredPass, true);
  assert.equal(completedPass, true);
  assert.equal(statePass.phase, 'idle');
  assert.equal(statePass.showWarning, false);
  assert.equal(statePass.blackoutScreen, false);

  // Branch B: Player keeps moving -> crush_cutscene turns screen 100% black on impact and restarts day
  const stateCrush = createRoadGiantState();
  startRoadGiantCrossing(stateCrush, {
    day: 6,
    playerX: 10,
    playerY: 0,
    playerZ: 60,
    playerEyeY: 1.68,
    forwardX: 0,
    forwardZ: 1,
    cameraYaw: Math.PI,
    cameraPitch: 0,
  });

  let enteredCrush = false;
  let sawImpactBlackout = false;
  let sawDeathRestart = false;
  let pz = 60;
  for (let i = 0; i < 120; i++) {
    pz += 0.25;
    const res = stepRoadGiantEncounter(stateCrush, {
      dt: 0.08,
      playerX: 10,
      playerY: 0,
      playerZ: pz,
      playerEyeY: 1.68,
      playerSpeedHoriz: 4.5,
      inputMoving: true,
      cameraYaw: Math.PI,
      cameraPitch: 0,
    });
    const crushPhaseNow: string = stateCrush.phase;
    if (crushPhaseNow === 'crush_cutscene') {
      enteredCrush = true;
      assert.equal(res.lockPlayerControl, true);
      assert.equal(res.overrideCamera, true);
    }
    if (res.events.includes('play_impact') || stateCrush.crushStage === 'impact_blackout') {
      sawImpactBlackout = true;
      assert.equal(stateCrush.blackoutScreen, true);
      assert.equal(stateCrush.showWarning, false);
    }
    if (res.events.includes('trigger_death_restart')) {
      sawDeathRestart = true;
      break;
    }
  }
  assert.equal(enteredCrush, true);
  assert.equal(sawImpactBlackout, true);
  assert.equal(sawDeathRestart, true);
});

test('recipe book safe page margins stay inside parchment ruled borders and spine shadow on both pages', () => {
  const left = getRecipeBookPageSafeInsets('left');
  const right = getRecipeBookPageSafeInsets('right');

  // Outer edges stay cleanly inside the 4.30% inner botanical ruled border
  assert.ok(left.leftPct > RECIPE_BOOK_PAPER_INNER_BORDER_X_PCT + 1.5);
  assert.ok(right.rightPct > RECIPE_BOOK_PAPER_INNER_BORDER_X_PCT + 1.5);

  // Spine edges clear both the inner border and the 6.64% spine fold gradient
  assert.ok(left.rightPct > RECIPE_BOOK_SPINE_SHADE_PCT + 1.0);
  assert.ok(right.leftPct > RECIPE_BOOK_SPINE_SHADE_PCT + 1.0);

  // Top & bottom stay inside the 3.13% vertical border + ~2% perspective taper
  assert.ok(left.topPct > RECIPE_BOOK_PAPER_INNER_BORDER_Y_PCT + 2.0);
  assert.ok(left.bottomPct > RECIPE_BOOK_PAPER_INNER_BORDER_Y_PCT + 2.0);
  assert.ok(right.topPct > RECIPE_BOOK_PAPER_INNER_BORDER_Y_PCT + 2.0);
  assert.ok(right.bottomPct > RECIPE_BOOK_PAPER_INNER_BORDER_Y_PCT + 2.0);

  // Safe inner box retains ample printable width & height
  assert.ok(100 - left.leftPct - left.rightPct >= 80);
  assert.ok(100 - right.leftPct - right.rightPct >= 80);
  assert.ok(100 - left.topPct - left.bottomPct >= 85);

  // Every spread in PT-BR and EN provides compact non-empty category headers & copy
  const allIngIds = INGREDIENT_LIST.map((i) => i.id);
  const allRecIds = CAULDRON_RECIPE_BOOK.map((r) => r.id);
  for (let s = 1; s < RECIPE_BOOK_TOTAL_SPREADS; s++) {
    const entry = getRecipeBookEntryForSpread(s);
    assert.ok(entry !== null);
    for (const lang of ['pt-BR', 'en'] as const) {
      const copy = getRecipeBookEntryCopy(entry, allIngIds, allRecIds, lang);
      assert.ok(copy.categoryShort.trim().length > 0 && copy.categoryShort.length <= 14);
      assert.ok(copy.title.trim().length > 0);
      assert.ok(copy.loreText.trim().length > 0);
      assert.ok(copy.highlightText.trim().length > 0);
    }
  }
});

test('left-click world interactions stay restricted to books while curtains and cabin lamp cord require [E]', () => {
  assert.equal(canTriggerWithLeftClick('book'), true);
  assert.equal(canTriggerWithLeftClick('window_curtain'), false);
  assert.equal(canTriggerWithLeftClick('lamp_cord'), false);
  assert.equal(canTriggerWithLeftClick('cabin_door'), false);
  assert.equal(canTriggerWithLeftClick('dragonfly_plush'), false);
  assert.equal(canTriggerWithLeftClick('order_board'), false);

  assert.equal(canDirectTapCabinProp('cabin_lamp_cord'), false);
  assert.equal(canDirectTapCabinProp('window_curtain_front_left'), false);
  assert.equal(canDirectTapCabinProp('window_curtain_front_right'), false);
  assert.equal(canDirectTapCabinProp('window_curtain_east'), false);

  const curtainPt = getLocalizedInteractablePrompt(
    {
      id: 'window_curtain_front_left',
      kind: 'window_curtain',
      x: 0,
      y: 0,
      z: 0,
      radius: 2,
      label: 'Janela Frontal',
      hint: '[E] Abrir / Fechar Cortina',
    },
    'pt-BR'
  );
  const curtainEn = getLocalizedInteractablePrompt(
    {
      id: 'window_curtain_front_left',
      kind: 'window_curtain',
      x: 0,
      y: 0,
      z: 0,
      radius: 2,
      label: 'Janela Frontal',
      hint: '[E] Abrir / Fechar Cortina',
    },
    'en'
  );
  const lampPt = getLocalizedInteractablePrompt(
    {
      id: 'cabin_lamp_cord',
      kind: 'lamp_cord',
      x: 0,
      y: 0,
      z: 0,
      radius: 2,
      label: 'Luminária Central',
      hint: '[E] Puxar Cordão',
    },
    'pt-BR'
  );
  const lampEn = getLocalizedInteractablePrompt(
    {
      id: 'cabin_lamp_cord',
      kind: 'lamp_cord',
      x: 0,
      y: 0,
      z: 0,
      radius: 2,
      label: 'Luminária Central',
      hint: '[E] Puxar Cordão',
    },
    'en'
  );

  assert.ok(curtainPt.hint.includes('[E]') && !/cliqu|click/i.test(curtainPt.hint));
  assert.ok(curtainEn.hint.includes('[E]') && !/cliqu|click/i.test(curtainEn.hint));
  assert.ok(lampPt.hint.includes('[E]') && !/cliqu|click/i.test(lampPt.hint));
  assert.ok(lampEn.hint.includes('[E]') && !/cliqu|click/i.test(lampEn.hint));
});

test('bottom HUD button hints setting defaults to enabled, persists in storage, and survives save sanitization', () => {
  const store = new Map<string, string>();
  const mockStorage: StorageLike = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => {
      store.set(k, v);
    },
  };

  assert.equal(hasStoredBottomHudHints(mockStorage), false);
  assert.equal(loadStoredBottomHudHints(mockStorage), true);

  saveStoredBottomHudHints(false, mockStorage);
  assert.equal(store.get(BOTTOM_HUD_HINTS_STORAGE_KEY), 'false');
  assert.equal(hasStoredBottomHudHints(mockStorage), true);
  assert.equal(loadStoredBottomHudHints(mockStorage), false);

  saveStoredBottomHudHints(true, mockStorage);
  assert.equal(store.get(BOTTOM_HUD_HINTS_STORAGE_KEY), 'true');
  assert.equal(loadStoredBottomHudHints(mockStorage), true);

  const disabledSave = sanitizeSerializableProgress({
    day: 2,
    settings: {
      bottomHudHintsEnabled: false,
    },
  });
  assert.ok(disabledSave !== null);
  assert.equal(disabledSave.settings.bottomHudHintsEnabled, false);

  const legacySave = sanitizeSerializableProgress({
    day: 2,
    settings: {
      headBobEnabled: true,
    },
  });
  assert.ok(legacySave !== null);
  assert.equal(legacySave.settings.bottomHudHintsEnabled, true);
});

test('recipe book right page model omits category/count subtitle and repeated text formula box for both discovered and undiscovered recipes', () => {
  const recipeEntry = getRecipeBookEntryForSpread(1)!;
  assert.equal(recipeEntry.kind, 'recipe');

  for (const lang of ['pt-BR', 'en'] as const) {
    // Undiscovered recipe: no subtitle, no text formula box, mystery title + lore + hint kept
    const unknownRight = getRecipeBookRightPageModel(recipeEntry, [], [], lang);
    assert.equal(unknownRight.isDiscovered, false);
    assert.equal(unknownRight.title, '???');
    assert.equal(unknownRight.subtitle, null);
    assert.equal(unknownRight.showTextFormulaBox, false);
    assert.ok(unknownRight.loreText.trim().length > 10);
    assert.ok(unknownRight.highlightTitle.trim().length > 0);
    assert.ok(unknownRight.highlightText.trim().length > 10);

    // Discovered recipe: no subtitle, no text formula box, prominent title + lore + effect kept
    const knownRight = getRecipeBookRightPageModel(
      recipeEntry,
      ['flor_orvalho', 'cogumelo_vidro'],
      ['elixir_orvalho'],
      lang
    );
    assert.equal(knownRight.isDiscovered, true);
    assert.notEqual(knownRight.title, '???');
    assert.equal(knownRight.subtitle, null);
    assert.equal(knownRight.showTextFormulaBox, false);
    assert.ok(knownRight.loreText.trim().length > 10);
    assert.ok(knownRight.highlightTitle.trim().length > 0);
    assert.ok(knownRight.highlightText.trim().length > 10);

    // Left-page icon data (formulaParts) remains untouched
    const fullCopy = getRecipeBookEntryCopy(
      recipeEntry,
      ['flor_orvalho', 'cogumelo_vidro'],
      ['elixir_orvalho'],
      lang
    );
    assert.equal(fullCopy.formulaParts.length, 2);
  }

  // Ingredient spreads keep their field-note subtitle while never showing a text formula box
  const indexRows = getRecipeBookCategoryIndexRows([], [], 'en');
  const ingEntry = getRecipeBookEntryForSpread(indexRows[3].startSpread)!;
  assert.equal(ingEntry.kind, 'ingredient');
  const ingRight = getRecipeBookRightPageModel(ingEntry, [ingEntry.id as IngredientId], [], 'en');
  assert.ok(ingRight.subtitle !== null && ingRight.subtitle.trim().length > 0);
  assert.equal(ingRight.showTextFormulaBox, false);
});

test('recipe book left card label displays ingredient names with + instead of potion name for recipes in PT-BR and EN', () => {
  const recipeEntry = getRecipeBookEntryForSpread(1)!;
  assert.equal(recipeEntry.kind, 'recipe');

  const unknownPt = getRecipeBookLeftCardLabel(recipeEntry, [], [], 'pt-BR');
  assert.equal(unknownPt.kind, 'recipe');
  assert.equal(unknownPt.text, '??? + ???');

  const partialPt = getRecipeBookLeftCardLabel(recipeEntry, ['flor_orvalho'], [], 'pt-BR');
  assert.equal(partialPt.text, 'Flor-de-Orvalho + ???');

  const knownPt = getRecipeBookLeftCardLabel(
    recipeEntry,
    ['flor_orvalho', 'cogumelo_vidro'],
    ['elixir_orvalho'],
    'pt-BR'
  );
  assert.equal(knownPt.text, 'Flor-de-Orvalho + Cogumelo Vidro');
  assert.ok(!knownPt.text.includes('Elixir'));

  const knownEn = getRecipeBookLeftCardLabel(
    recipeEntry,
    ['flor_orvalho', 'cogumelo_vidro'],
    ['elixir_orvalho'],
    'en'
  );
  assert.equal(knownEn.parts.length, 2);
  assert.ok(!knownEn.text.includes('Dew Elixir'));
  assert.ok(knownEn.text.includes(' + '));

  // Complex 3-ingredient recipe formats 3 parts with + even when masked
  const complexIndex = getRecipeBookCategoryIndexRows([], [], 'pt-BR')[1];
  const complexEntry = getRecipeBookEntryForSpread(complexIndex.startSpread)!;
  assert.equal(complexEntry.kind, 'recipe');
  const complexUnknown = getRecipeBookLeftCardLabel(complexEntry, [], [], 'en');
  assert.equal(complexUnknown.text, '??? + ??? + ???');

  // Ingredient entries still show the ingredient's own name (or ??? if undiscovered)
  const ingIndex = getRecipeBookCategoryIndexRows([], [], 'en')[3];
  const ingEntry = getRecipeBookEntryForSpread(ingIndex.startSpread)!;
  assert.equal(ingEntry.kind, 'ingredient');
  assert.equal(getRecipeBookLeftCardLabel(ingEntry, [], [], 'en').text, '???');
  assert.notEqual(
    getRecipeBookLeftCardLabel(ingEntry, [ingEntry.id as IngredientId], [], 'en').text,
    '???'
  );
});

test('recipe book desk pickup gating, backpack bestiary exclusion, and key [6] unequip helper work cleanly', () => {
  // 1. Save sanitization defaults hasRecipeBook to false on fresh saves, preserves true when collected,
  //    and unlocks automatically on legacy saves that already discovered cauldron recipes
  const freshSave = sanitizeSerializableProgress({ day: 1 });
  assert.ok(freshSave);
  assert.equal(freshSave.hasRecipeBook, false);

  const collectedSave = sanitizeSerializableProgress({ day: 2, hasRecipeBook: true });
  assert.ok(collectedSave);
  assert.equal(collectedSave.hasRecipeBook, true);

  const legacyRecipeSave = sanitizeSerializableProgress({
    day: 3,
    discoveredRecipes: ['elixir_orvalho'],
  });
  assert.ok(legacyRecipeSave);
  assert.equal(legacyRecipeSave.hasRecipeBook, true);

  // 2. Localized prompts for cabin_recipe_book & E-only direct tap restriction
  const ptPrompt = getLocalizedInteractablePrompt(
    {
      id: 'cabin_recipe_book',
      kind: 'recipe_book',
      label: 'Livro de Receitas',
      hint: '[E] LIVRO DE RECEITAS',
      x: 2.85,
      y: 1.0,
      z: -0.64,
      radius: 3.0,
    },
    'pt-BR'
  );
  assert.equal(ptPrompt.hint, '[E] LIVRO DE RECEITAS');
  const enPrompt = getLocalizedInteractablePrompt(
    {
      id: 'cabin_recipe_book',
      kind: 'recipe_book',
      label: 'Livro de Receitas',
      hint: '[E] LIVRO DE RECEITAS',
      x: 2.85,
      y: 1.0,
      z: -0.64,
      radius: 3.0,
    },
    'en'
  );
  assert.equal(enPrompt.label, 'Recipe Book');
  assert.equal(enPrompt.hint, '[E] Recipe Book');
  assert.equal(canDirectTapCabinProp('cabin_recipe_book'), false);

  // 3. Bestiary never appears inside backpack inventory slots after pickup on study desk
  const bagWithBestiaryUnlocked = buildBackpackInventoryEntries({
    craftedPotions: createEmptyPotions(),
    healingPotions: 1,
    emptyFlasks: 1,
    ingredients: createEmptyIngredients(),
    hasWateringCan: true,
    hasBestiaryKit: true,
    hasRaincoat: true,
    wearingRaincoat: false,
    polaroidFilmCartridges: 1,
  });
  assert.equal(
    bagWithBestiaryUnlocked.some((e) => e.kind === 'bestiary' || e.key === 'bestiary'),
    false
  );
  assert.equal(
    bagWithBestiaryUnlocked.some((e) => e.kind === 'watering_can'),
    true
  );

  // 4. Key [6] unequip helper returns false when hands are empty & no UI/camera/book open,
  //    and returns true whenever any held item, camera viewfinder, book, or menu is active
  const emptyHandsState = {
    leftHandItem: 'none' as const,
    polaroidViewfinderActive: false,
    polaroidEquipPhase: 'stored' as const,
    activeOverlay: 'none' as const,
    activeStation: 'none' as const,
    hasDialogue: false,
    backpackPhase: 'closed' as const,
    bestiaryBookPhase: 'closed' as const,
    recipeBookPhase: 'closed' as const,
    cameraFov: 70,
  };
  assert.equal(hasAnyHandOrUiToUnequip(emptyHandsState), false);
  assert.equal(
    hasAnyHandOrUiToUnequip({ ...emptyHandsState, polaroidEquipPhase: 'lowering' }),
    false
  );
  for (const item of [
    'parcel_box',
    'potion',
    'empty_flask',
    'ingredient',
    'watering_can',
    'bestiary',
    'recipe_book',
    'polaroid_film',
  ] as const) {
    assert.equal(hasAnyHandOrUiToUnequip({ ...emptyHandsState, leftHandItem: item }), true);
  }
  assert.equal(
    hasAnyHandOrUiToUnequip({ ...emptyHandsState, polaroidViewfinderActive: true }),
    true
  );
  assert.equal(
    hasAnyHandOrUiToUnequip({ ...emptyHandsState, polaroidEquipPhase: 'raising' }),
    true
  );
  assert.equal(
    hasAnyHandOrUiToUnequip({ ...emptyHandsState, activeOverlay: 'list' }),
    true
  );
  assert.equal(
    hasAnyHandOrUiToUnequip({ ...emptyHandsState, activeStation: 'order_board' }),
    true
  );
  assert.equal(hasAnyHandOrUiToUnequip({ ...emptyHandsState, hasDialogue: true }), true);
  assert.equal(hasAnyHandOrUiToUnequip({ ...emptyHandsState, backpackPhase: 'open' }), true);
});

test('EN localization covers town/alley/shop 3D signs, berry/box/sign prompts, scenic labels, lantern modes, alchemy ops, and 100-coin reward cap', () => {
  // 1. 3D Town entrance, alley, and shop exterior signboards in EN (no Portuguese text leakage)
  for (const townId of TOWN_IDS) {
    const entranceEn = getTownEntranceSignLines(townId, 'en', ['Fallback']);
    assert.ok(entranceEn.length >= 2);
    assert.ok(entranceEn.every((line) => line.length > 0 && !/[ãõçáéíóú]/i.test(line)));

    const alleyEn = getTownAlleySignLines(townId, 'en', ['Fallback']);
    assert.ok(alleyEn.some((line) => line.includes('PLAZA')));
    assert.ok(alleyEn.every((line) => !/\b(PRACA|ATELIE|ARMAZEM|FRASCOS|OFICINA)\b/i.test(line)));
  }

  for (const shopId of [
    'lantern_atelier',
    'pocket_warehouse',
    'flask_cork_shop',
    'map_stall',
    'travel_apothecary',
    'dragonfly_workshop',
  ] as const) {
    const shopLinesEn = getShopSignLines(shopId, 'en', ['Fallback A', 'Fallback B', 'Fallback C']);
    assert.equal(shopLinesEn.length, 3);
    assert.ok(shopLinesEn.every((line) => line.length > 0 && !/[ãõçáéíóú]/i.test(line)));
  }

  // 2. Interactable prompts in EN for signposts, delivery boxes, and all berry bush variants
  const townSignEn = getLocalizedInteractablePrompt(
    {
      id: 'sign-town-mushroom_skylight',
      kind: 'signpost',
      x: 0,
      y: 0,
      z: 0,
      radius: 2,
      label: 'Placa',
      hint: '[E] Ler',
    },
    'en'
  );
  assert.match(townSignEn.label, /Sign/i);
  assert.match(townSignEn.hint, /MUSHROOM|SKYLIGHT/i);

  const alleySignEn = getLocalizedInteractablePrompt(
    {
      id: 'sign-alley-willow_root',
      kind: 'signpost',
      x: 0,
      y: 0,
      z: 0,
      radius: 2,
      label: 'Placa',
      hint: '[E] Ler',
    },
    'en'
  );
  assert.match(alleySignEn.label, /Plaza/i);

  const boxPromptEn = getLocalizedInteractablePrompt(
    {
      id: 'box-1',
      kind: 'delivery_box',
      x: 0,
      y: 0,
      z: 0,
      radius: 2,
      label: 'Caixa',
      hint: '[E] Entregar',
    },
    'en'
  );
  assert.match(boxPromptEn.label, /Delivery/i);
  assert.match(boxPromptEn.hint, /Speak with Recipient/i);

  for (const [id, ptLabel, expected] of [
    ['berry-bush-veloz-0', 'Arbusto Veloz', /Swift/i],
    ['berry-bush-revig-1', 'Arbusto Revigorante', /Vitality/i],
    ['berry-bush-salto-2', 'Arbusto de Salto', /Spring/i],
  ] as const) {
    const berryEn = getLocalizedInteractablePrompt(
      {
        id,
        kind: 'berry_bush',
        x: 0,
        y: 0,
        z: 0,
        radius: 2,
        label: ptLabel,
        hint: '[E] Colher',
      },
      'en'
    );
    assert.match(berryEn.label, expected);
    assert.match(berryEn.hint, /Eat Berry/i);
  }

  // 3. Scenic Polaroid labels localize cleanly both directions
  assert.equal(localizeScenicLabel('Cabana · Dia 2', 'en'), 'Cabin · Day 2');
  assert.equal(localizeScenicLabel('Floresta · Dia 4', 'en'), 'Forest · Day 4');
  assert.equal(localizeScenicLabel('Cabin · Day 3', 'pt-BR'), 'Cabana · Dia 3');

  // 4. Lantern light profile labels in EN
  assert.equal(getLanternLightProfile('off', 50, 1, false, 1, 0, 'en').label, 'Off');
  assert.equal(getLanternLightProfile('low', 50, 1, false, 1, 0, 'en').label, 'Low Light');
  assert.equal(getLanternLightProfile('strong', 50, 1, false, 1, 0, 'en').label, 'Strong Light');
  assert.equal(getLanternLightProfile('low', 0, 1, false, 1, 0, 'en').label, 'Ember Glow');

  // 5. Alchemy inventory/contract helper messages in EN
  const inv = createEmptyPotions();
  const shelf = createEmptyPotions();
  const storeFail = storePotionInShelf('elixir_orvalho', inv, shelf, 'en');
  assert.equal(storeFail.ok, false);
  assert.match(storeFail.message, /do not have/i);

  const takeFail = takePotionFromShelfInventory('elixir_orvalho', inv, shelf, 'en');
  assert.equal(takeFail.ok, false);
  assert.match(takeFail.message, /stored on the Shelf/i);

  const orders = createOrdersForDay(4, 8);
  const picked = selectOrderContract(
    orders[0].id,
    null,
    orders,
    createEmptyPackedBoxes(),
    null,
    true,
    'en'
  );
  assert.equal(picked.ok, true);
  assert.match(picked.message, /accepted/i);
  const abandoned = abandonActiveOrder(
    orders[0].id,
    orders,
    inv,
    createEmptyPackedBoxes(),
    null,
    'en'
  );
  assert.equal(abandoned.ok, true);
  assert.match(abandoned.message, /Canceled Order/i);

  const packed = packPotionIntoBox(orders[0], inv, createEmptyPackedBoxes(), orders[0].id, 'en');
  assert.equal(packed.ok, false);
  assert.match(packed.message, /Brew loose .* before packing/i);

  // 6. Delivery coin reward never exceeds the 100-coin cap even on high complex orders with full upgrades
  const maxUpgrades = {
    ...createInitialUpgrades(),
    reputationLevel: 3,
    fragileSeals: 3,
  };
  const expensiveOrder = {
    ...orders[0],
    potionId: 'salto_estelar' as PotionId,
    requiredCount: 3,
    isFragile: true,
    isExpress: true,
    rewardCoins: 180,
  };
  const reward = computeDeliveryReward(expensiveOrder, maxUpgrades, 'en');
  assert.ok(reward.coins <= 100 && reward.coins >= 1);
  assert.ok(!/[ãõçáéíóú]/i.test(reward.bonusNote));
});

test('Recipe Book stacks flush atop Bestiary on starting study desk and rewritten PT-BR/EN tutorial copy matches current mechanics cleanly', () => {
  // 1. Recipe Book rests directly atop the Bestiary with matching XZ/rotation and zero mesh clipping
  assert.equal(STUDY_DESK_BOOK_STACK_LAYOUT.recipeBookDeskX, STUDY_DESK_BOOK_STACK_LAYOUT.bestiaryDeskX);
  assert.equal(STUDY_DESK_BOOK_STACK_LAYOUT.recipeBookDeskZ, STUDY_DESK_BOOK_STACK_LAYOUT.bestiaryDeskZ);
  assert.equal(
    STUDY_DESK_BOOK_STACK_LAYOUT.recipeBookRotationY,
    STUDY_DESK_BOOK_STACK_LAYOUT.bestiaryRotationY
  );
  const bestiaryTopY =
    STUDY_DESK_BOOK_STACK_LAYOUT.bestiaryDeskY +
    STUDY_DESK_BOOK_STACK_LAYOUT.bestiaryTopLocalOffsetY;
  const stackedBottomY =
    STUDY_DESK_BOOK_STACK_LAYOUT.recipeBookStackedDeskY +
    STUDY_DESK_BOOK_STACK_LAYOUT.recipeBookBottomLocalOffsetY;
  assert.ok(
    Math.abs(stackedBottomY - bestiaryTopY) < 0.001,
    `Expected stacked Recipe Book bottom (${stackedBottomY}) to sit flush on Bestiary top (${bestiaryTopY})`
  );
  const unstackedBottomY =
    STUDY_DESK_BOOK_STACK_LAYOUT.recipeBookUnstackedDeskY +
    STUDY_DESK_BOOK_STACK_LAYOUT.recipeBookBottomLocalOffsetY;
  assert.ok(
    Math.abs(unstackedBottomY - STUDY_DESK_BOOK_STACK_LAYOUT.blotterTopLocalY) < 0.001,
    `Expected unstacked Recipe Book bottom (${unstackedBottomY}) to sit flush on blotter (${STUDY_DESK_BOOK_STACK_LAYOUT.blotterTopLocalY})`
  );

  // 2. Step 1 stays active while either Study Kit or Recipe Book remains uncollected, and covers 2-step books + 10-shot Polaroid
  const order = createOrdersForDay(1, 1)[0];
  const targetTown = TOWN_CENTER_BY_ID[order.townId];
  const base = {
    completedDeliveriesCount: 0,
    deliveries: [order],
    activeContractOrderId: null as string | null,
    hourFloat: 13.0,
    hasBestiaryKit: false,
    hasRecipeBook: false,
    hasRaincoat: false,
    wearingRaincoat: false,
    ingredients: createEmptyIngredients(),
    craftedPotions: createEmptyPotions(),
    shelfPotions: createEmptyPotions(),
    cauldronIngredients: [] as IngredientId[],
    packingBenchPotionId: null as PotionId | null,
    equippedIngredientId: null as IngredientId | null,
    equippedPotionId: null as PotionId | null,
    holdingEmptyFlask: false,
    packedBoxes: createEmptyPackedBoxes(),
    isCarryingBox: false,
    isMounted: false,
    playerX: 0,
    playerZ: 0,
  };

  for (const lang of ['pt-BR', 'en'] as const) {
    // Step 1 keeps only the direct desk-items line and omits the old 2nd paragraph (10 poses / [Z] / [Q] / [X])
    const bothMissing = getFirstDeliveryTutorialStep(base, lang)!;
    assert.equal(bothMissing.stepNumber, 1);
    assert.equal(bothMissing.totalSteps, 15);
    assert.equal(bothMissing.tip, '');
    assert.doesNotMatch(bothMissing.instruction, /\[Z\]|\[Q\]|\[X\]|\b10\b/);

    const onlyRecipeMissing = getFirstDeliveryTutorialStep(
      { ...base, hasBestiaryKit: true, hasRecipeBook: false },
      lang
    )!;
    assert.equal(onlyRecipeMissing.stepNumber, 1);
    assert.equal(onlyRecipeMissing.tip, '');
    assert.match(onlyRecipeMissing.instruction, lang === 'en' ? /Recipe Book/ : /Livro de Receitas/);

    // Step 2 focuses only on gathering 2 herbs & crouching [Ctrl] near animals
    const s2 = getFirstDeliveryTutorialStep(
      { ...base, hasBestiaryKit: true, hasRecipeBook: true },
      lang
    )!;
    assert.equal(s2.stepNumber, 2);
    assert.equal(s2.id, 'forage_and_stealth');
    assert.match(s2.instruction, /\[Ctrl\]/);
    assert.equal(s2.tip, '');

    // Step 3 focuses only on resting in bed until dusk + short Settings note
    const s3 = getFirstDeliveryTutorialStep(
      {
        ...base,
        hasBestiaryKit: true,
        hasRecipeBook: true,
        ingredients: { ...createEmptyIngredients(), flor_orvalho: 2 },
      },
      lang
    )!;
    assert.equal(s3.stepNumber, 3);
    assert.equal(s3.id, 'wait_night');
    assert.match(s3.tip, lang === 'en' ? /Settings/ : /Configurações/);

    // Step 4: Order Board
    const s4 = getFirstDeliveryTutorialStep(
      { ...base, hasBestiaryKit: true, hasRecipeBook: true, hourFloat: 19.2 },
      lang
    )!;
    assert.equal(s4.stepNumber, 4);
    assert.equal(s4.id, 'pick_order');
    assert.equal(s4.tip, '');

    // Step 5: Gather missing herbs + Recipe Book [Q]
    const s5 = getFirstDeliveryTutorialStep(
      {
        ...base,
        hasBestiaryKit: true,
        hasRecipeBook: true,
        hourFloat: 19.2,
        activeContractOrderId: order.id,
      },
      lang
    )!;
    assert.equal(s5.stepNumber, 5);
    assert.equal(s5.id, 'gather_ingredients');
    assert.match(s5.tip, /\[Q\]/);

    // Step 7: Bottle potion cleanly without extra shelf/film tip clutter
    const s7 = getFirstDeliveryTutorialStep(
      {
        ...base,
        hasBestiaryKit: true,
        hasRecipeBook: true,
        hourFloat: 19.2,
        activeContractOrderId: order.id,
        cauldronIngredients: ['flor_orvalho', 'cogumelo_vidro'],
      },
      lang
    )!;
    assert.equal(s7.stepNumber, 7);
    assert.equal(s7.id, 'bottle_potion');
    assert.equal(s7.tip, '');

    // Step 9: Seal parcel + [4] hand slot tip
    const s9 = getFirstDeliveryTutorialStep(
      {
        ...base,
        hasBestiaryKit: true,
        hasRecipeBook: true,
        hourFloat: 19.2,
        activeContractOrderId: order.id,
        packingBenchPotionId: order.potionId,
      },
      lang
    )!;
    assert.equal(s9.stepNumber, 9);
    assert.equal(s9.id, 'seal_parcel');
    assert.match(s9.tip, /\[4\]/);

    // Step 12: Fly to destination town with beacon / Map [3] + Lantern RMB tip
    const s12 = getFirstDeliveryTutorialStep(
      {
        ...base,
        hasBestiaryKit: true,
        hasRecipeBook: true,
        hourFloat: 19.2,
        activeContractOrderId: order.id,
        packedBoxes: { ...createEmptyPackedBoxes(), [order.townId]: 1 },
        hasRaincoat: true,
        wearingRaincoat: true,
        isCarryingBox: true,
        isMounted: true,
        playerX: 0,
        playerZ: 0,
      },
      lang
    )!;
    assert.equal(s12.stepNumber, 12);
    assert.equal(s12.id, 'fly_to_town');
    assert.match(s12.instruction, /\[3\]/);
    if (lang === 'en') {
      assert.match(s12.instruction, /\(Map \[3\]\)/);
      assert.equal(/or Map \[3\]/i.test(s12.instruction), false);
    } else {
      assert.match(s12.instruction, /\(Mapa \[3\]\)/);
      assert.equal(/ou Mapa \[3\]/i.test(s12.instruction), false);
    }

    // Step 13: Deliver at door once near destination town
    const s13 = getFirstDeliveryTutorialStep(
      {
        ...base,
        hasBestiaryKit: true,
        hasRecipeBook: true,
        hourFloat: 19.2,
        activeContractOrderId: order.id,
        packedBoxes: { ...createEmptyPackedBoxes(), [order.townId]: 1 },
        hasRaincoat: true,
        wearingRaincoat: true,
        isCarryingBox: true,
        isMounted: true,
        playerX: targetTown.x,
        playerZ: targetTown.z,
      },
      lang
    )!;
    assert.equal(s13.stepNumber, 13);
    assert.equal(s13.id, 'deliver_order');
    assert.match(s13.instruction, /\[4\]/);
    assert.match(s13.instruction, lang === 'en' ? /address plaque/i : /placa de endereço/i);

    // Step 14: Return to cabin without spoiling Day 5+ road giant encounter
    const s14 = getFirstDeliveryTutorialStep(
      {
        ...base,
        hasBestiaryKit: true,
        hasRecipeBook: true,
        completedDeliveriesCount: 1,
        hourFloat: 20.0,
        playerX: -85,
        playerZ: 18,
      },
      lang
    )!;
    assert.equal(s14.stepNumber, 14);
    assert.equal(s14.id, 'return_cabin');
    assert.ok(!/gigant|giant|stalker|5ª noite|5th night|dia 5|day 5/i.test(`${s14.heading} ${s14.instruction} ${s14.tip}`));

    // Every card stays concise and touch adaptation strips raw PC bracket keys cleanly
    for (const step of [bothMissing, s2, s3, s4, s5, s7, s9, s12, s13, s14]) {
      assert.ok(step.instruction.length <= 120, `Instruction too long (${step.instruction.length}) on step ${step.stepNumber}: ${step.instruction}`);
      assert.ok(step.tip.length <= 95, `Tip too long (${step.tip.length}) on step ${step.stepNumber}: ${step.tip}`);
      const adaptedInstr = adaptControlPromptText(step.instruction, 'touch', lang);
      const adaptedTip = adaptControlPromptText(step.tip, 'touch', lang);
      assert.ok(!/\[(E|F|Q|Z|X|1|3|4|Ctrl)\]/i.test(`${adaptedInstr} ${adaptedTip}`), `Raw bracket leaked in ${lang} touch mode: ${adaptedInstr} | ${adaptedTip}`);
    }
  }
});

test('window curtain hitbox stays clear of study desk, raycast prioritizes 3 individual desk pickups, and save/tutorial track all 3 items', () => {
  // 1. East window curtain collider (winGroup y=1.85, x=3.45, rotY=+PI/2) stays strictly on curtain/window
  //    without descending onto the desk items (y ~ 0.98..1.10, x = 2.62)
  const eastWinY = 1.85;
  const eastWinX = 3.45;
  const curtainBottomY =
    eastWinY + CABIN_WINDOW_CURTAIN_HITBOX.localY - CABIN_WINDOW_CURTAIN_HITBOX.height / 2;
  const curtainInnerWorldX =
    eastWinX + CABIN_WINDOW_CURTAIN_HITBOX.localZ - CABIN_WINDOW_CURTAIN_HITBOX.depth / 2;
  const deskPropsTopY = 0.2 + STUDY_DESK_BOOK_STACK_LAYOUT.recipeBookStackedDeskY + 0.03;
  assert.ok(
    curtainBottomY > deskPropsTopY + 0.25,
    `Curtain collider bottom (${curtainBottomY}) must stay well above desk props (${deskPropsTopY})`
  );
  assert.ok(
    curtainInnerWorldX > 3.06,
    `Curtain collider inner X (${curtainInnerWorldX}) must not protrude over the study desk (<= 3.06)`
  );

  // 2. Raycast priority prefers tabletop collectibles over window_curtain and takes Recipe Book before Bestiary on stack
  const camOverCurtain = resolveDeskAndCurtainRaycastPriority(
    [
      { id: 'window_curtain_east', kind: 'window_curtain', distance: 1.9 },
      { id: 'cabin_polaroid_camera', kind: 'polaroid_camera', distance: 2.1 },
    ],
    { hasPolaroidCamera: false, hasBestiaryKit: false, hasRecipeBook: false }
  );
  assert.equal(camOverCurtain?.id, 'cabin_polaroid_camera');

  const stackFirstTakesRecipe = resolveDeskAndCurtainRaycastPriority(
    [
      { id: 'window_curtain_east', kind: 'window_curtain', distance: 1.8 },
      { id: 'cabin_study_desk', kind: 'study_desk', distance: 2.0 },
      { id: 'cabin_recipe_book', kind: 'recipe_book', distance: 2.02 },
    ],
    { hasPolaroidCamera: false, hasBestiaryKit: false, hasRecipeBook: false }
  );
  assert.equal(stackFirstTakesRecipe?.id, 'cabin_recipe_book');

  // Even if ray grazes bottom Bestiary while Recipe Book sits atop it, 1st [E] still collects Recipe Book first
  const grazeBottomWhileStacked = resolveDeskAndCurtainRaycastPriority(
    [{ id: 'cabin_study_desk', kind: 'study_desk', distance: 2.0 }],
    { hasPolaroidCamera: false, hasBestiaryKit: false, hasRecipeBook: false }
  );
  assert.equal(grazeBottomWhileStacked?.id, 'cabin_recipe_book');

  // After Recipe Book is removed, 2nd [E] on the stack selects Bestiary underneath
  const stackSecondTakesBestiary = resolveDeskAndCurtainRaycastPriority(
    [
      { id: 'window_curtain_east', kind: 'window_curtain', distance: 1.8 },
      { id: 'cabin_study_desk', kind: 'study_desk', distance: 2.0 },
    ],
    { hasPolaroidCamera: false, hasBestiaryKit: false, hasRecipeBook: true }
  );
  assert.equal(stackSecondTakesBestiary?.id, 'cabin_study_desk');

  // Plain curtain hit when aiming solely at the curtain still toggles curtain
  const curtainOnly = resolveDeskAndCurtainRaycastPriority(
    [{ id: 'window_curtain_east', kind: 'window_curtain', distance: 2.1 }],
    { hasPolaroidCamera: false, hasBestiaryKit: false, hasRecipeBook: false }
  );
  assert.equal(curtainOnly?.id, 'window_curtain_east');

  // 3. Individual localized prompts for camera & bestiary
  const camEn = getLocalizedInteractablePrompt(
    {
      id: 'cabin_polaroid_camera',
      kind: 'polaroid_camera',
      label: 'Câmera Polaroid',
      hint: '[E] CÂMERA POLAROID',
      x: 2.62,
      y: 1.04,
      z: -0.49,
      radius: 3.0,
    },
    'en'
  );
  assert.equal(camEn.label, 'Polaroid Camera');
  assert.equal(camEn.hint, '[E] Polaroid Camera');

  const bestEn = getLocalizedInteractablePrompt(
    {
      id: 'cabin_study_desk',
      kind: 'study_desk',
      label: 'Bestiário',
      hint: '[E] BESTIÁRIO',
      x: 2.62,
      y: 1.01,
      z: -0.79,
      radius: 3.0,
    },
    'en'
  );
  assert.equal(bestEn.label, 'Bestiary');
  assert.equal(bestEn.hint, '[E] Bestiary');

  // 4. Save sanitization preserves independent cameraUnlocked vs bestiary.unlocked & migrates legacy saves
  const camOnlySave = sanitizeSerializableProgress({
    day: 1,
    bestiary: { unlocked: false, cameraUnlocked: true, discoveredIds: [], lastPage: 0 },
  });
  assert.ok(camOnlySave);
  assert.ok(Object.keys(camOnlySave).length <= 40);
  assert.equal(camOnlySave.bestiary?.cameraUnlocked, true);
  assert.equal(camOnlySave.bestiary?.unlocked, false);

  const legacyKitSave = sanitizeSerializableProgress({
    day: 2,
    bestiary: { unlocked: true, discoveredIds: [], lastPage: 0 },
  });
  assert.ok(legacyKitSave);
  assert.equal(legacyKitSave.bestiary?.unlocked, true);
  assert.equal(legacyKitSave.bestiary?.cameraUnlocked, true);

  // 5. Tutorial Step 1 explicitly guides collecting all 3 items on the desk and tracks each item 1 by 1
  const order = createOrdersForDay(1, 1)[0];
  const baseTut = {
    completedDeliveriesCount: 0,
    deliveries: [order],
    activeContractOrderId: null as string | null,
    hourFloat: 13.0,
    hasPolaroidCamera: false,
    hasBestiaryKit: false,
    hasRecipeBook: false,
    hasRaincoat: false,
    wearingRaincoat: false,
    ingredients: createEmptyIngredients(),
    craftedPotions: createEmptyPotions(),
    shelfPotions: createEmptyPotions(),
    cauldronIngredients: [] as IngredientId[],
    packingBenchPotionId: null as PotionId | null,
    equippedIngredientId: null as IngredientId | null,
    equippedPotionId: null as PotionId | null,
    holdingEmptyFlask: false,
    packedBoxes: createEmptyPackedBoxes(),
    isCarryingBox: false,
    isMounted: false,
    playerX: 0,
    playerZ: 0,
  };

  for (const lang of ['pt-BR', 'en'] as const) {
    const all3 = getFirstDeliveryTutorialStep(baseTut, lang)!;
    assert.equal(all3.stepNumber, 1);
    assert.ok(all3.instruction.includes('3'));
    assert.ok(!/\[E\]/i.test(`${all3.instruction} ${all3.tip}`));

    const twoLeft = getFirstDeliveryTutorialStep(
      { ...baseTut, hasPolaroidCamera: true },
      lang
    )!;
    assert.equal(twoLeft.stepNumber, 1);
    assert.ok(twoLeft.instruction.includes('2'));
    assert.match(twoLeft.instruction, lang === 'en' ? /Recipe Book/ : /Livro de Receitas/);
    assert.match(twoLeft.instruction, lang === 'en' ? /Bestiary/ : /Bestiário/);

    const oneLeft = getFirstDeliveryTutorialStep(
      { ...baseTut, hasPolaroidCamera: true, hasRecipeBook: true, hasBestiaryKit: false },
      lang
    )!;
    assert.equal(oneLeft.stepNumber, 1);
    assert.match(oneLeft.instruction, lang === 'en' ? /Bestiary/ : /Bestiário/);

    const done3 = getFirstDeliveryTutorialStep(
      { ...baseTut, hasPolaroidCamera: true, hasRecipeBook: true, hasBestiaryKit: true },
      lang
    )!;
    assert.equal(done3.stepNumber, 2);
  }
});

test('interaction prompt shows single self-contained action line without top label and flower particles are removed', () => {
  const hudSrc = fs.readFileSync(
    fileURLToPath(new URL('../components/GameHud.tsx', import.meta.url)),
    'utf8'
  );
  assert.ok(!hudSrc.includes('{hud.activePrompt.label &&'), 'GameHud must not render top object label line');
  assert.ok(hudSrc.includes('hud.activePrompt.hint || hud.activePrompt.label'), 'GameHud renders single centered action line');

  const worldSrc = fs.readFileSync(
    fileURLToPath(new URL('./worldBuilder.ts', import.meta.url)),
    'utf8'
  );
  const engineSrc = fs.readFileSync(
    fileURLToPath(new URL('./engine.ts', import.meta.url)),
    'utf8'
  );
  assert.ok(!worldSrc.includes('dayFlowerFirefliesPoints'), 'worldBuilder must not spawn flower particles');
  assert.ok(!engineSrc.includes('dayFlowerFirefliesPoints'), 'engine must not update flower particles');

  const wildEn = getLocalizedInteractablePrompt(
    {
      id: 'flower-campo-1',
      kind: 'wild_plant',
      label: 'Flor do Campo',
      hint: '[E] Colher Flor do Campo',
      x: 0,
      y: 0,
      z: 0,
      radius: 3.3,
      ingredientId: 'flor_campo',
    },
    'en'
  );
  assert.equal(wildEn.hint, '[E] Harvest Meadow Daisy (+Seed)');

  const plushEn = getLocalizedInteractablePrompt(
    {
      id: 'dragonfly_plush',
      kind: 'dragonfly_plush',
      label: 'Pelúcia de Libélula',
      hint: '[E] Apertar Pelúcia',
      x: 0,
      y: 0,
      z: 0,
      radius: 2.2,
    },
    'en'
  );
  assert.equal(plushEn.hint, '[E] Squeeze Plushie');

  const shopEn = getLocalizedInteractablePrompt(
    {
      id: 'shop-lantern_atelier',
      kind: 'shop_counter',
      shopId: 'lantern_atelier',
      label: 'Ateliê das Lanternas',
      hint: '[E] Falar e Comprar · Ateliê das Lanternas',
      x: 0,
      y: 0,
      z: 0,
      radius: 4.1,
    },
    'en'
  );
  assert.ok(shopEn.hint.includes('Lantern Atelier'));
});

test('playLightningStrike3D omits 8-bit oscillator chirp and uses filtered storm noise only', () => {
  const audioSrc = fs.readFileSync(
    fileURLToPath(new URL('./audio.ts', import.meta.url)),
    'utf8'
  );
  const startIdx = audioSrc.indexOf('public playLightningStrike3D(');
  const endIdx = audioSrc.indexOf('public playThunder3D(');
  assert.ok(startIdx > 0 && endIdx > startIdx);
  const lightningMethodBody = audioSrc.slice(startIdx, endIdx);
  assert.ok(!lightningMethodBody.includes('createOscillator'), 'playLightningStrike3D must not synthesize 8-bit oscillator zaps');
  assert.ok(lightningMethodBody.includes('createStormNoiseBuffer'), 'playLightningStrike3D must use organic filtered noise');
});

test('graphics quality presets, storage persistence, and PS1 resolution scaling work across high, medium, and low', () => {
  assert.deepEqual(computePs1InternalSize(1280, 720), { width: 426, height: 240 });
  assert.deepEqual(computePs1InternalSize(1280, 720, 'high'), { width: 426, height: 240 });
  assert.deepEqual(computePs1InternalSize(1280, 720, 'medium'), { width: 320, height: 180 });
  assert.deepEqual(computePs1InternalSize(1024, 768, 'medium'), { width: 280, height: 210 });
  assert.deepEqual(computePs1InternalSize(1280, 720, 'low'), { width: 256, height: 192 });
  assert.deepEqual(computePs1InternalSize(390, 844, 'low').width, 192);

  assert.equal(GRAPHICS_QUALITY_PRESETS.high.maxWorldLights, 10);
  assert.equal(GRAPHICS_QUALITY_PRESETS.medium.maxWorldLights, 6);
  assert.equal(GRAPHICS_QUALITY_PRESETS.low.maxWorldLights, 3);
  assert.equal(GRAPHICS_QUALITY_PRESETS.low.secondaryParticles, false);
  assert.ok(GRAPHICS_QUALITY_PRESETS.low.fogFarScale < GRAPHICS_QUALITY_PRESETS.medium.fogFarScale);

  assert.equal(cycleGraphicsQuality('high'), 'medium');
  assert.equal(cycleGraphicsQuality('medium'), 'low');
  assert.equal(cycleGraphicsQuality('low'), 'high');

  assert.equal(isValidGraphicsQuality('low'), true);
  assert.equal(isValidGraphicsQuality('ultra'), false);
  assert.equal(getGraphicsQualityLabel('low', 'pt-BR'), 'Fraco');
  assert.equal(getGraphicsQualityLabel('low', 'en'), 'Low');

  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  };
  assert.equal(loadStoredGraphicsQuality(mockStorage), 'high');
  saveStoredGraphicsQuality('low', mockStorage);
  assert.equal(store.get(GRAPHICS_QUALITY_KEY), 'low');
  assert.equal(loadStoredGraphicsQuality(mockStorage), 'low');
  store.set(GRAPHICS_QUALITY_KEY, 'invalid');
  assert.equal(loadStoredGraphicsQuality(mockStorage), 'high');
});

test('mergeStaticGroupMeshes merges compatible static meshes and preserves interactive/skipped objects and ground targets', () => {
  const root = new THREE.Group();
  const matA = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const matB = new THREE.MeshBasicMaterial({ color: 0x00ff00 });

  const box1 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), matA);
  box1.position.set(2, 0, 0);
  box1.renderOrder = 3;
  const box2 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), matA);
  box2.position.set(-2, 0, 0);
  box2.renderOrder = 3;

  const ground1 = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), matB);
  const ground2 = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), matB);
  ground2.position.set(4, 0, 0);

  const interactable = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), matA);
  interactable.userData.interactableId = 'test_prop';
  const noMergeProp = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), matA);
  noMergeProp.userData.noMerge = true;
  const skippedProp = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), matA);
  const hiddenProp = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), matA);
  hiddenProp.visible = false;

  root.add(box1, box2, ground1, ground2, interactable, noMergeProp, skippedProp, hiddenProp);

  const groundTargets: THREE.Object3D[] = [ground1, ground2];
  const groundSet = new Set<THREE.Object3D>([ground1, ground2]);
  const tracked: THREE.BufferGeometry[] = [];

  const reduced = mergeStaticGroupMeshes(root, {
    trackGeo: <T extends THREE.BufferGeometry>(g: T) => {
      tracked.push(g);
      return g;
    },
    skipObjects: new Set([skippedProp]),
    groundSurfaceSet: groundSet,
    groundSurfaceTargets: groundTargets,
  });

  // 2 matA boxes merged into 1 (-1), 2 matB ground planes merged into 1 (-1) => reduced = 2
  assert.equal(reduced, 2);
  assert.equal(tracked.length, 2);
  assert.equal(interactable.parent, root);
  assert.equal(noMergeProp.parent, root);
  assert.equal(skippedProp.parent, root);
  assert.equal(hiddenProp.parent, root);
  assert.equal(box1.parent, null);
  assert.equal(box2.parent, null);
  assert.equal(groundTargets.length, 1);
  assert.ok(groundTargets[0] instanceof THREE.Mesh);
  assert.notEqual(groundTargets[0], ground1);
  assert.notEqual(groundTargets[0], ground2);

  const mergedBoxMesh = root.children.find(
    (c): c is THREE.Mesh =>
      c instanceof THREE.Mesh &&
      c !== interactable &&
      c !== noMergeProp &&
      c !== skippedProp &&
      c !== hiddenProp &&
      c.material === matA
  );
  assert.ok(mergedBoxMesh);
  assert.equal(mergedBoxMesh.renderOrder, 3);

  matA.dispose();
  matB.dispose();
  for (const g of tracked) g.dispose();
});

test('createCachedGroundSampler caches ground lookups within threshold and recomputes beyond threshold', () => {
  let calls = 0;
  const cached = createCachedGroundSampler((x, z) => {
    calls += 1;
    return x * 2 + z * 0.5;
  }, 0.05);

  assert.equal(cached(10, 4), 22);
  assert.equal(calls, 1);
  // Within 0.05 threshold in both x and z -> returns cached value without invoking underlying sampler
  assert.equal(cached(10.03, 3.97), 22);
  assert.equal(calls, 1);
  // Beyond threshold -> recomputes
  assert.equal(cached(10.1, 4), 10.1 * 2 + 2);
  assert.equal(calls, 2);
});

test('main menu orbital camera stays safely above cabin roof and chimney and outside cabin bounds across full rotation', () => {
  const baseY = groundHeightAt(CABIN_CENTER.x, CABIN_CENTER.z);
  const fullCycleSec = (Math.PI * 2) / 0.14;
  for (let i = 0; i <= 180; i++) {
    const t = (i / 180) * fullCycleSec;
    const pose = computeTitleOrbitCameraPose(t, baseY);
    assert.ok(
      pose.y >= baseY + TITLE_CAMERA_MIN_Y_OFFSET,
      `Camera y=${pose.y.toFixed(2)} must stay >= min safe y ${(baseY + TITLE_CAMERA_MIN_Y_OFFSET).toFixed(2)}`
    );
    assert.ok(
      pose.y > baseY + CABIN_ROOF_PEAK_HEIGHT + 1.0 &&
        pose.y > baseY + CABIN_CHIMNEY_PEAK_HEIGHT + 1.0,
      `Camera y=${pose.y.toFixed(2)} must clear roof ridge and chimney top by > 1m`
    );
    const insideCabinFootprint =
      Math.abs(pose.x - CABIN_CENTER.x) <= 4.3 &&
      pose.z >= CABIN_CENTER.z - 4.2 &&
      pose.z <= CABIN_CENTER.z + 5.4;
    assert.equal(insideCabinFootprint, false, `Orbit at t=${t.toFixed(2)} must never intersect cabin footprint`);
  }
});

test('night sky stars stay sparse, 1x1 native pixel sized, softly tinted, and render behind rain/silhouettes', () => {
  assert.ok(NIGHT_STAR_COUNT <= 100, `Expected sparse star count <= 100, got ${NIGHT_STAR_COUNT}`);
  assert.equal(NIGHT_STAR_PIXEL_SIZE, 1.0);

  let seed = 1337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const data = generateNightStarfieldLayout(rand, NIGHT_STAR_COUNT);
  assert.equal(data.positions.length, NIGHT_STAR_COUNT * 3);
  assert.equal(data.baseAlphas.length, NIGHT_STAR_COUNT);

  let maxAlpha = 0;
  let minAlpha = 1;
  for (let i = 0; i < data.count; i++) {
    maxAlpha = Math.max(maxAlpha, data.baseAlphas[i]);
    minAlpha = Math.min(minAlpha, data.baseAlphas[i]);
    assert.ok(data.positions[i * 3 + 1] > 15, 'Stars remain above horizon plane');
  }
  assert.ok(maxAlpha <= 0.62, `Star alpha cap must remain subtle (<= 0.62), got ${maxAlpha}`);
  assert.ok(minAlpha >= 0.1, `Star alpha minimum remains visible, got ${minAlpha}`);

  const worldSrc = fs.readFileSync(
    fileURLToPath(new URL('./worldBuilder.ts', import.meta.url)),
    'utf8'
  );
  assert.ok(worldSrc.includes('depthWrite: false'), 'Stars must not write to depth buffer');
  assert.ok(worldSrc.includes('starsPoints.renderOrder = -1'), 'Stars render before rain/transparent layers');
});

test('polaroid film hand equip, [X] camera insertion guards, didactic first-time hint, and left-click shelf storage work cleanly', () => {
  // 1. [X] while holding Polaroid film inserts only when camera is unlocked and not full (< 10)
  assert.equal(
    resolvePolaroidKeyXAction({
      holdingPolaroidFilm: false,
      hasPolaroidCamera: true,
      filmRemaining: 10,
      cartridges: 1,
    }),
    'toggle_viewfinder'
  );
  assert.equal(
    resolvePolaroidKeyXAction({
      holdingPolaroidFilm: true,
      hasPolaroidCamera: false,
      filmRemaining: 0,
      cartridges: 2,
    }),
    'blocked_no_camera'
  );
  assert.equal(
    resolvePolaroidKeyXAction({
      holdingPolaroidFilm: true,
      hasPolaroidCamera: true,
      filmRemaining: POLAROID_FILM_CAPACITY,
      cartridges: 2,
    }),
    'blocked_full'
  );
  assert.equal(
    resolvePolaroidKeyXAction({
      holdingPolaroidFilm: true,
      hasPolaroidCamera: true,
      filmRemaining: 3,
      cartridges: 0,
    }),
    'blocked_empty'
  );
  assert.equal(
    resolvePolaroidKeyXAction({
      holdingPolaroidFilm: true,
      hasPolaroidCamera: true,
      filmRemaining: 4,
      cartridges: 2,
    }),
    'insert_film'
  );

  // 2. Left-click shelf storage requires holding polaroid_film, valid place target, and no modal/mount/order-board conflict
  assert.equal(
    canLeftClickStorePolaroidFilmOnShelf({
      holdingPolaroidFilm: true,
      isMounted: false,
      hasOrderBoardTarget: false,
      shelfTarget: { kind: 'place', item: 'polaroid_film', slotIndex: 2 },
      modalBlocked: false,
    }),
    true
  );
  assert.equal(
    canLeftClickStorePolaroidFilmOnShelf({
      holdingPolaroidFilm: false,
      isMounted: false,
      hasOrderBoardTarget: false,
      shelfTarget: { kind: 'place', item: 'polaroid_film', slotIndex: 2 },
      modalBlocked: false,
    }),
    false
  );
  assert.equal(
    canLeftClickStorePolaroidFilmOnShelf({
      holdingPolaroidFilm: true,
      isMounted: true,
      hasOrderBoardTarget: false,
      shelfTarget: { kind: 'place', item: 'polaroid_film', slotIndex: 2 },
      modalBlocked: false,
    }),
    false
  );
  assert.equal(
    canLeftClickStorePolaroidFilmOnShelf({
      holdingPolaroidFilm: true,
      isMounted: false,
      hasOrderBoardTarget: true,
      shelfTarget: { kind: 'place', item: 'polaroid_film', slotIndex: 2 },
      modalBlocked: false,
    }),
    false
  );
  assert.equal(
    canLeftClickStorePolaroidFilmOnShelf({
      holdingPolaroidFilm: true,
      isMounted: false,
      hasOrderBoardTarget: false,
      shelfTarget: { kind: 'take', item: 'polaroid_film', slotIndex: 2 },
      modalBlocked: false,
    }),
    false
  );
  assert.equal(
    canLeftClickStorePolaroidFilmOnShelf({
      holdingPolaroidFilm: true,
      isMounted: false,
      hasOrderBoardTarget: false,
      shelfTarget: { kind: 'place', item: 'polaroid_film', slotIndex: 2 },
      modalBlocked: true,
    }),
    false
  );

  // 3. Touch prompt adaptation keeps the didactic [X] hint and shelf store prompt natural in PT-BR & EN
  const ptTouchHint = adaptControlPromptText(
    'Dica: pegue o Filme Polaroid na mão pelo inventário e aperte [X] para inseri-lo na câmera.',
    'touch',
    'pt-BR'
  );
  assert.ok(!ptTouchHint.includes('[X]') && ptTouchHint.includes('toque em Câmera'));
  const enTouchHint = adaptControlPromptText(
    'Tip: take Polaroid Film into your hand from the inventory and press [X] to insert it into the camera.',
    'touch',
    'en'
  );
  assert.ok(!enTouchHint.includes('[X]') && enTouchHint.includes('tap Camera'));

  // 4. Save sanitization preserves bestiary.filmHintShown while keeping top-level Firestore snapshot <= 40 keys
  const sanitized = sanitizeSerializableProgress({
    day: 2,
    bestiary: {
      unlocked: true,
      discoveredIds: [],
      lastPage: 0,
      filmRemaining: 6,
      filmHintShown: true,
    },
  });
  assert.ok(sanitized);
  assert.equal(sanitized.bestiary?.filmHintShown, true);
  const payload = buildFirestoreSavePayload('uid_film_hint', sanitized);
  assert.ok(Object.keys(payload.snapshot).length <= 40);
  assert.equal(payload.snapshot.bestiary?.filmHintShown, true);

  // 5. Engine wiring verifies backpack click equips film in hand without auto-reloading
  const engineSrc = fs.readFileSync(
    fileURLToPath(new URL('./engine.ts', import.meta.url)),
    'utf8'
  );
  assert.ok(
    engineSrc.includes("} else if (entry.kind === 'polaroid_film') {\n      this.equipPolaroidFilmInHand();"),
    'Clicking polaroid_film in backpack must equip it in hand'
  );
  assert.ok(
    engineSrc.includes("if (code === 'KeyX') this.handlePolaroidKeyX();"),
    'KeyX must route through handlePolaroidKeyX'
  );

  // 6. Bottom-right HUD omits held-item indicator texts ("Em mãos:" / "Holding:")
  const hudSrc = fs.readFileSync(
    fileURLToPath(new URL('../components/GameHud.tsx', import.meta.url)),
    'utf8'
  );
  assert.equal(hudSrc.includes('Em mãos:'), false);
  assert.equal(hudSrc.includes('Holding:'), false);
});

test('roads remain clear of procedural roadside mirror puddles and wet-stone rim meshes', () => {
  assert.equal(MIRROR_PUDDLES.length, 0);
  for (const t of [0.22, 0.37, 0.54, 0.71, 0.85]) {
    const pt = sampleRoutePoint('mirror_bridge', t);
    assert.equal(isPointInMirrorPuddle(pt.x, pt.z), false);
  }
  const worldBuilderSrc = fs.readFileSync(
    fileURLToPath(new URL('./worldBuilder.ts', import.meta.url)),
    'utf8'
  );
  assert.equal(worldBuilderSrc.includes('puddlesGroup'), false);
  assert.equal(worldBuilderSrc.includes('MIRROR_PUDDLES'), false);
});

test('dragonfly hydration blocks [Shift] sprint after 2 dry days, well bucket restores sprint & leg-running keeps full speed', () => {
  // 1. Hydration state transitions: 2 consecutive days without water disables [Shift] sprint
  let care = createInitialDragonflyCareState();
  assert.equal(care.dryDays, 0);
  assert.equal(care.wateringCanWater, MAX_WATERING_CAN_WATER);
  assert.equal(canDragonflySprint(care), true);

  const night1 = advanceDragonflyHydrationNight(care);
  care = night1.nextState;
  assert.equal(care.dryDays, 1);
  assert.equal(night1.becameDehydrated, false);
  assert.equal(canDragonflySprint(care), true);

  const night2 = advanceDragonflyHydrationNight(care);
  care = night2.nextState;
  assert.equal(care.dryDays, DRAGONFLY_DEHYDRATION_DAYS);
  assert.equal(night2.becameDehydrated, true);
  assert.equal(canDragonflySprint(care), false);

  // Physics gates [Shift] sprint when dragonflyCanSprint is false, then restores 16.5 speed when recovered
  const makeMountedFlyer = (yOffset: number): PlayerBodyState => ({
    x: 0,
    y: floorHeightAt(0, 35) + yOffset,
    z: 35,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: 0,
    pitch: 0,
    grounded: false,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    isCrouching: false,
    isMounted: true,
    staminaExhausted: false,
    walkDistance: 0,
  });

  const dehydratedFlyer = makeMountedFlyer(3.0);
  for (let i = 0; i < 60; i++) {
    stepPlayerMovement(
      dehydratedFlyer,
      {
        forward: 1,
        strafe: 0,
        sprint: true,
        crouching: false,
        jumpJustPressed: false,
        jumpHeld: false,
        ascend: 0,
        dragonflyCanSprint: canDragonflySprint(care),
      },
      0.05,
      [],
      100
    );
  }
  const dehydratedSpeed = Math.hypot(dehydratedFlyer.vx, dehydratedFlyer.vz);
  assert.ok(
    Math.abs(dehydratedSpeed - 11.2) < 0.35,
    `Dehydrated dragonfly must stay capped at cruise speed (~11.2), got ${dehydratedSpeed.toFixed(2)}`
  );

  // 2. Full cabin well bucket workflow: lower -> raise -> refill watering can -> take bucket -> hydrate dragonfly -> return empty bucket
  const lowerRes = lowerWellBucket(care, 'pt-BR');
  assert.equal(lowerRes.ok, true);
  assert.equal(lowerRes.nextState.wellBucketState, 'bottom_water');

  const raiseRes = raiseWellBucket(lowerRes.nextState, 'en');
  assert.equal(raiseRes.ok, true);
  assert.equal(raiseRes.nextState.wellBucketState, 'top_full');

  // Cannot refill watering can unless player holds the watering can
  const failRefillNoCan = refillWateringCanAtWell(
    { ...raiseRes.nextState, wateringCanWater: 0 },
    true,
    false,
    'en'
  );
  assert.equal(failRefillNoCan.ok, false);

  // Refilling watering can while holding it fills 0 -> MAX_WATERING_CAN_WATER without emptying the well bucket
  const okRefill = refillWateringCanAtWell(
    { ...raiseRes.nextState, wateringCanWater: 0 },
    true,
    true,
    'en'
  );
  assert.equal(okRefill.ok, true);
  assert.equal(okRefill.nextState.wateringCanWater, MAX_WATERING_CAN_WATER);
  assert.equal(okRefill.nextState.wellBucketState, 'top_full');

  // Watering garden beds enforces water count > 0
  const beds = createInitialGardenBeds();
  beds[0].stage = 'planted_dry';
  beds[0].ingredientId = 'flor_orvalho';
  const emptyCanWater = waterGardenBed(beds[0], true, 'en', 0);
  assert.equal(emptyCanWater.ok, false);
  const filledCanWater = waterGardenBed(beds[0], true, 'en', okRefill.nextState.wateringCanWater);
  assert.equal(filledCanWater.ok, true);

  // Pick up filled bucket, hydrate dragonfly (recovering missed days & restoring [Shift] sprint), then return empty bucket
  const takeRes = takeFilledWellBucket(okRefill.nextState, 'pt-BR');
  assert.equal(takeRes.ok, true);
  assert.equal(takeRes.nextState.wellBucketState, 'in_hand_full');

  const hydrateRes = hydrateDragonflyWithBucket(takeRes.nextState, 'pt-BR');
  assert.equal(hydrateRes.ok, true);
  assert.equal(hydrateRes.restoredSprint, true);
  assert.equal(hydrateRes.recoveredNight, true);
  assert.equal(hydrateRes.nextState.dryDays, 0);
  assert.equal(hydrateRes.nextState.hydratedToday, true);
  assert.equal(hydrateRes.nextState.wellBucketState, 'in_hand_empty');
  assert.equal(canDragonflySprint(hydrateRes.nextState), true);

  const returnRes = returnBucketToWell(hydrateRes.nextState, 'pt-BR');
  assert.equal(returnRes.ok, true);
  assert.equal(returnRes.nextState.wellBucketState, 'top_empty');

  const recoveredFlyer = makeMountedFlyer(3.0);
  for (let i = 0; i < 60; i++) {
    stepPlayerMovement(
      recoveredFlyer,
      {
        forward: 1,
        strafe: 0,
        sprint: true,
        crouching: false,
        jumpJustPressed: false,
        jumpHeld: false,
        ascend: 0,
        dragonflyCanSprint: canDragonflySprint(hydrateRes.nextState),
      },
      0.05,
      [],
      100
    );
  }
  const recoveredSpeed = Math.hypot(recoveredFlyer.vx, recoveredFlyer.vz);
  assert.ok(
    Math.abs(recoveredSpeed - 16.5) < 0.35,
    `Hydrated dragonfly must restore [Shift] sprint speed (~16.5), got ${recoveredSpeed.toFixed(2)}`
  );

  // Sleeping resets any held bucket cleanly back onto the well
  assert.equal(
    resetWellBucketForNewDay(takeRes.nextState).wellBucketState,
    'top_full'
  );
  assert.equal(
    resetWellBucketForNewDay(hydrateRes.nextState).wellBucketState,
    'top_empty'
  );

  // 3. Low-altitude leg-running blend activates at minFlyY over dry land, suppresses over water, and matches flight velocity
  assert.equal(computeDragonflyGroundRunBlend(0.9, false), 1);
  assert.equal(computeDragonflyGroundRunBlend(0.9, true), 0);
  assert.equal(computeDragonflyGroundRunBlend(2.0, false), 0);

  const groundFlyer = makeMountedFlyer(0.9);
  for (let i = 0; i < 60; i++) {
    stepPlayerMovement(
      groundFlyer,
      {
        forward: 1,
        strafe: 0,
        sprint: true,
        crouching: false,
        jumpJustPressed: false,
        jumpHeld: false,
        ascend: -1,
        dragonflyCanSprint: true,
      },
      0.05,
      [],
      100
    );
  }
  const groundRunSpeed = Math.hypot(groundFlyer.vx, groundFlyer.vz);
  assert.ok(
    Math.abs(groundRunSpeed - recoveredSpeed) < 0.25,
    `Leg-running speed (${groundRunSpeed.toFixed(2)}) must match airborne flight speed (${recoveredSpeed.toFixed(2)})`
  );

  const airAudio = computeDragonflyFlightAudioParams({
    active: true,
    mounted: true,
    speed3d: 14,
    verticalSpeed: 0,
    bankAngle: 0,
    boostActive: false,
    altitude: 2.5,
    groundRunFactor: 0,
    dfX: 0,
    dfY: 2.5,
    dfZ: 0,
    listenerX: 0,
    listenerY: 2.5,
    listenerZ: 0,
  });
  const legAudio = computeDragonflyFlightAudioParams({
    active: true,
    mounted: true,
    speed3d: 14,
    verticalSpeed: 0,
    bankAngle: 0,
    boostActive: false,
    altitude: 0.9,
    groundRunFactor: 1,
    dfX: 0,
    dfY: 0.9,
    dfZ: 0,
    listenerX: 0,
    listenerY: 0.9,
    listenerZ: 0,
  });
  assert.ok(
    legAudio.wingGain === 0 &&
      legAudio.wingNoiseGain === 0 &&
      airAudio.wingGain > 0.08 &&
      airAudio.wingNoiseGain > 0.05,
    'Wing buzz mutes when running on legs'
  );

  // 4. Static well collider, persistence under <= 40 snapshot keys, localized prompts, and HUD compliance
  const colliders = createStaticColliders();
  const hasWellCollider = colliders.some(
    (c) =>
      Math.abs((c.minX + c.maxX) * 0.5 - WELL_POS.x) < 0.3 &&
      Math.abs((c.minZ + c.maxZ) * 0.5 - WELL_POS.z) < 0.3
  );
  assert.equal(hasWellCollider, true, 'Water well must have static collision beside cabin');

  const saved = sanitizeSerializableProgress({
    day: 4,
    bestiary: {
      unlocked: true,
      discoveredIds: [],
      lastPage: 0,
      dragonflyCare: hydrateRes.nextState,
    },
  });
  assert.ok(saved);
  assert.equal(saved.bestiary?.dragonflyCare?.hydratedToday, true);
  const fsPayload = buildFirestoreSavePayload('uid_df_care', saved);
  assert.ok(Object.keys(fsPayload.snapshot).length <= 40);
  assert.equal(fsPayload.snapshot.bestiary?.dragonflyCare?.dryDays, 0);

  const wellEn = getLocalizedInteractablePrompt(
    {
      id: 'cabin_water_well',
      kind: 'water_well',
      label: 'Poço de Água',
      hint: '[E] Descer o balde no poço',
      x: WELL_POS.x,
      y: 1,
      z: WELL_POS.z,
      radius: 3.4,
    },
    'en'
  );
  assert.equal(wellEn.label, 'Water Well');

  const worldSrc = fs.readFileSync(
    fileURLToPath(new URL('./worldBuilder.ts', import.meta.url)),
    'utf8'
  );
  assert.ok(worldSrc.includes('dragonflyLegs'));
  assert.ok(worldSrc.includes('water_well'));

  const hudSrc = fs.readFileSync(
    fileURLToPath(new URL('../components/GameHud.tsx', import.meta.url)),
    'utf8'
  );
  assert.equal(hudSrc.includes('Em mãos:'), false);
  assert.equal(hudSrc.includes('Holding:'), false);
  assert.ok(hudSrc.includes('wateringCanWater'));
});

test('cabin wood shed, finite forest sticks, hearth heating, and cold cap mechanics work end-to-end', () => {
  // 1. Finite forest stick spawns cover both cabin yard and forest while avoiding walls, roads, lakes, and towns
  const stickSpawns = generateForestStickSpawns(5150);
  assert.equal(stickSpawns.length, FOREST_STICK_COUNT);
  assert.ok(FOREST_STICK_COUNT >= 100, 'Expected abundant forest and cabin-yard sticks');
  const nearCabinCount = stickSpawns.filter((s) => Math.hypot(s.x, s.z) <= 18.5).length;
  assert.ok(nearCabinCount >= 10, `Expected easy-to-find sticks near cabin, got ${nearCabinCount}`);
  for (const s of stickSpawns) {
    const insideCabinFootprint = Math.abs(s.x) < 5.0 && Math.abs(s.z) < 4.8;
    assert.equal(insideCabinFootprint, false, `Stick ${s.id} overlaps cabin interior`);
    assert.ok(Math.hypot(s.x, s.z) >= 6.0, `Stick ${s.id} too close to cabin walls`);
    assert.ok(distanceToAnyRoad(s.x, s.z) >= 2.2, `Stick ${s.id} overlaps a road`);
    assert.equal(sampleLakeStateAt(s.x, s.z).inLake, false, `Stick ${s.id} inside lake`);
  }

  // 2. Collecting sticks, storing in wood shed, and withdrawing obey finite caps
  let fire = createInitialCabinFireState();
  assert.equal(isCabinHearthLit(fire), true);
  assert.equal(canCauldronHeat(fire), true);

  for (let i = 0; i < MAX_CARRIED_STICKS; i++) {
    const pick = collectForestStick(fire, stickSpawns[i].id, 'pt-BR');
    assert.equal(pick.ok, true);
    fire = pick.nextState;
  }
  assert.equal(fire.sticksCarried, MAX_CARRIED_STICKS);
  const overCap = collectForestStick(fire, stickSpawns[MAX_CARRIED_STICKS].id, 'pt-BR');
  assert.equal(overCap.ok, false);

  const dupPick = collectForestStick({ ...fire, sticksCarried: 0 }, stickSpawns[0].id, 'pt-BR');
  assert.equal(dupPick.ok, false);

  const deposit = depositSticksToShed(fire, 'pt-BR');
  assert.equal(deposit.ok, true);
  assert.equal(deposit.deposited, MAX_CARRIED_STICKS);
  fire = deposit.nextState;
  assert.equal(fire.sticksCarried, 0);
  assert.equal(fire.shedSticks, Math.min(MAX_WOOD_SHED_STICKS, 3 + MAX_CARRIED_STICKS));

  const withdraw = withdrawStickFromShed(fire, 1, 'en');
  assert.equal(withdraw.ok, true);
  fire = withdraw.nextState;
  assert.equal(fire.sticksCarried, 1);

  // 3. Burning fuel auto-consumes from wood shed until exhausted, extinguishing hearth & freezing cauldron
  let emptyShedFire = {
    ...fire,
    sticksCarried: 0,
    shedSticks: 1,
    hearthFuel: 0.4,
    hearthLit: true,
  };
  const stepAutoPull = stepCabinHearthFuel(emptyShedFire, 6.0); // 6h * 0.085 = 0.51 > 0.4 -> pulls 1 stick from shed
  assert.equal(stepAutoPull.autoConsumedFromShed, 1);
  assert.equal(stepAutoPull.extinguishedNow, false);
  assert.equal(stepAutoPull.nextState.shedSticks, 0);
  assert.equal(isCabinHearthLit(stepAutoPull.nextState), true);

  const stepBurnOut = stepCabinHearthFuel(stepAutoPull.nextState, 20.0);
  assert.equal(stepBurnOut.extinguishedNow, true);
  assert.equal(isCabinHearthLit(stepBurnOut.nextState), false);
  assert.equal(canCauldronHeat(stepBurnOut.nextState), false);

  // Relighting from carried stick restores hearth & cauldron heat
  const relit = feedCabinHearth({ ...stepBurnOut.nextState, sticksCarried: 1 }, 'pt-BR');
  assert.equal(relit.ok, true);
  assert.equal(relit.relit, true);
  assert.equal(isCabinHearthLit(relit.nextState), true);
  assert.equal(canCauldronHeat(relit.nextState), true);

  // Overnight hearth burn extinguishes when out of sticks and replenishes a finite batch of forest sticks
  const harvestedBeforeNight = FOREST_STICK_DAILY_REPLENISH_COUNT + 4;
  const nightOut = advanceCabinFireNight({
    ...stepBurnOut.nextState,
    harvestedStickIds: stickSpawns.slice(0, harvestedBeforeNight).map((s) => s.id),
  });
  assert.equal(nightOut.extinguished, true);
  assert.equal(nightOut.replenishedCount, FOREST_STICK_DAILY_REPLENISH_COUNT);
  assert.equal(
    nightOut.nextState.harvestedStickIds.length,
    harvestedBeforeNight - FOREST_STICK_DAILY_REPLENISH_COUNT
  );

  // 4. Unheated cabin causes chill -> pendingCold -> 3-night cold with 75% HP & Stamina caps
  const indoorCold = createInitialColdExposureState();
  for (let i = 0; i < 320; i++) {
    stepRainColdExposure(
      indoorCold,
      {
        rainIntensity: 0,
        isInsideCabin: true,
        wearingRaincoat: false,
        cabinHearthLit: false,
        isNight: true,
      },
      0.25
    );
  }
  assert.equal(indoorCold.pendingCold, true);
  resolveDayTransitionCold(indoorCold);
  assert.equal(indoorCold.hasCold, true);
  assert.equal(indoorCold.coldNightsRemaining, 3);

  const sickHp = getEffectiveColdMaxHealth(120, true);
  const sickStam = getEffectiveColdMaxStamina(100, true);
  assert.equal(sickHp, 90);
  assert.equal(sickStam, 75);
  assert.equal(getEffectiveColdMaxHealth(120, false), 120);
  assert.equal(getEffectiveColdMaxStamina(100, false), 100);

  // Physics stamina clamp obeys maxStamina when player has a cold
  const coldBody: PlayerBodyState = {
    x: 0,
    y: 0,
    z: 8,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: 0,
    pitch: 0,
    grounded: true,
    coyoteTimer: 0.1,
    jumpBufferTimer: 0,
    walkDistance: 0,
    isMounted: false,
  };
  const colliders = createStaticColliders();
  let curStamina = 74;
  for (let i = 0; i < 10; i++) {
    const moveCold = stepPlayerMovement(
      coldBody,
      {
        forward: 0,
        strafe: 0,
        sprint: false,
        jumpJustPressed: false,
        jumpHeld: false,
        ascend: 0,
        maxStamina: sickStam,
      },
      0.05,
      colliders,
      curStamina
    );
    curStamina = moveCold.stamina;
  }
  assert.equal(curStamina, 75);

  // Static wood shed collider exists on the East side of cabin
  const hasShedCollider = colliders.some(
    (c) =>
      Math.abs((c.minX + c.maxX) * 0.5 - WOOD_SHED_POS.x) < 0.2 &&
      Math.abs((c.minZ + c.maxZ) * 0.5 - WOOD_SHED_POS.z) < 0.2
  );
  assert.equal(hasShedCollider, true);

  // Audio hearth profile silences when hearthLit is false
  const silentHearth = computeCabinHearthAudioProfile({
    inCabin: true,
    listenerX: CABIN_HEARTH_POS.x,
    listenerY: CABIN_HEARTH_POS.y,
    listenerZ: CABIN_HEARTH_POS.z,
    hearthLit: false,
  });
  assert.equal(silentHearth.bedGain, 0);
  assert.equal(silentHearth.crackleGainScale, 0);

  // Firestore payload preserves cabinFireState + coldNightsRemaining within <= 40 snapshot keys
  const saved = sanitizeSerializableProgress({
    day: 5,
    coldState: indoorCold,
    bestiary: {
      unlocked: true,
      discoveredIds: [],
      lastPage: 0,
      cabinFireState: relit.nextState,
    },
  });
  assert.ok(saved);
  assert.equal(saved.coldState.coldNightsRemaining, 3);
  assert.equal(saved.bestiary?.cabinFireState?.hearthLit, true);
  const fsPayload = buildFirestoreSavePayload('uid_cabin_fire', saved);
  assert.ok(Object.keys(fsPayload.snapshot).length <= 40);

  // English localization + HUD cap bar visualization checks
  const shedEn = getLocalizedInteractablePrompt(
    {
      id: 'wood_shed',
      kind: 'wood_shed',
      label: 'Armazém de Madeira',
      hint: '[E] Guardar',
      x: WOOD_SHED_POS.x,
      y: 1,
      z: WOOD_SHED_POS.z,
      radius: 3.4,
    },
    'en'
  );
  assert.equal(shedEn.label, 'Wood Shed');

  const hudSrc = fs.readFileSync(
    fileURLToPath(new URL('../components/GameHud.tsx', import.meta.url)),
    'utf8'
  );
  assert.ok(hudSrc.includes('capPercent'));
  assert.ok(hudSrc.includes('coldNightsRemaining'));
  assert.equal(hudSrc.includes('Em mãos:'), false);
  assert.equal(hudSrc.includes('Holding:'), false);
});

test('mounted dragonfly touches ground cleanly without sinking and keeps wings completely still on ground', () => {
  const ground = groundHeightAt(0, 24);
  const body: PlayerBodyState = {
    x: 0,
    y: ground + DRAGONFLY_MOUNT_MIN_ALTITUDE,
    z: 24,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: 0,
    pitch: 0,
    grounded: false,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    walkDistance: 0,
    isMounted: true,
  };

  const colliders = createStaticColliders();
  sanitizeMountedTakeoffState(body, colliders);
  assert.ok(body.y >= ground + DRAGONFLY_MOUNT_MIN_ALTITUDE - 1e-6);

  // At rest or moving at minimum ground altitude, hoverBob is suppressed and foot sole (~1.007m below dragonflyGroup) does not sink
  body.y = ground + DRAGONFLY_MOUNT_MIN_ALTITUDE;
  const groundPoseA = computeMountedDragonflyPose(body, 0.2, 0.1, false);
  const groundPoseB = computeMountedDragonflyPose(body, 1.9, 0.1, false);
  assert.equal(groundPoseA.y, groundPoseB.y);
  assert.ok(groundPoseA.y - ground >= 1.007, `Expected >= 1.007m clearance above ground, got ${groundPoseA.y - ground}`);

  // Wing animation stops completely while on ground (groundRunMix === 1) across any elapsed time
  for (let i = 0; i < 4; i++) {
    const w0 = computeDragonflyWingPose(true, 1, 0.0, i);
    const w1 = computeDragonflyWingPose(true, 1, 1.37, i);
    const w2 = computeDragonflyWingPose(true, 1, 8.91, i);
    assert.equal(w0.rotZ, w1.rotZ);
    assert.equal(w1.rotZ, w2.rotZ);
    assert.equal(w0.rotY, w1.rotY);
    assert.ok(Math.abs(w0.rotY) > 0.2);
  }

  // Lifting into flight (groundRunMix === 0) resumes wing flapping smoothly
  const flySampleA = computeDragonflyWingPose(true, 0, 0.0, 0);
  const flySampleB = computeDragonflyWingPose(true, 0, 0.04, 0);
  assert.notEqual(flySampleA.rotZ, flySampleB.rotZ);

  // Stationary legs on ground remain symmetrically planted even if walkDistance is non-zero
  const idleLegL = computeDragonflyLegPose(true, 1, 5.4, 0, 1, -1);
  const idleLegR = computeDragonflyLegPose(true, 1, 5.4, 0, 1, 1);
  assert.equal(idleLegL.hipRotX, 0);
  assert.equal(idleLegR.hipRotX, 0);
  assert.equal(idleLegL.hipRotZ, -idleLegR.hipRotZ);
  assert.equal(idleLegL.kneeRotX, idleLegR.kneeRotX);

  // Moving legs on ground animate alternating stride
  const runLegA = computeDragonflyLegPose(true, 1, 0.3, 8.5, 0, 1);
  const runLegB = computeDragonflyLegPose(true, 1, 0.7, 8.5, 0, 1);
  assert.notEqual(runLegA.hipRotX, runLegB.hipRotX);
});

test('strict direct raycast interaction requires valid distance, unobstructed sightline, and zero side-cone fallback', () => {
  assert.equal(isDirectInteractableHitValid(2.1, 2.4, Infinity), true);
  assert.equal(isDirectInteractableHitValid(2.4, 2.4, 2.4), true);
  assert.equal(isDirectInteractableHitValid(2.55, 2.4, Infinity), false);
  assert.equal(isDirectInteractableHitValid(2.1, 2.4, 1.4), false);
  assert.equal(isDirectInteractableHitValid(-0.2, 2.4, Infinity), false);

  const engineSrc = fs.readFileSync(
    fileURLToPath(new URL('./engine.ts', import.meta.url)),
    'utf8'
  );
  assert.equal(engineSrc.includes('Gentle gaze-cone fallback'), false);
  assert.equal(engineSrc.includes('hitReachBonus'), false);
  assert.ok(engineSrc.includes('isDirectInteractableHitValid('));

  const decorSrc = fs.readFileSync(
    fileURLToPath(new URL('./cabinDecorBuilder.ts', import.meta.url)),
    'utf8'
  );
  assert.ok(decorSrc.includes('beamMesh.raycast = () => {}'));
  assert.ok(decorSrc.includes('poolMesh.raycast = () => {}'));
});

test('sleeping and automatic dawn cancel all undelivered orders cleanly without phantom leftovers', () => {
  const day1Orders = createOrdersForDay(1, 1);
  const orderHand = day1Orders[0];
  const orderDropped = day1Orders[1];
  const orderBenchOnly = day1Orders[2];

  const potionsBeforeSleep = {
    ...createEmptyPotions(),
    [orderHand.potionId]: 0,
    [orderDropped.potionId]: 1,
  };

  const carriedHand: CarriedParcel = {
    orderId: orderHand.id,
    townId: orderHand.townId,
    townName: orderHand.townName,
    recipient: orderHand.recipient,
    potionId: orderHand.potionId,
    potionName: orderHand.potionName,
    reinforced: false,
    potionCount: 2,
    slot: 'hand',
  };
  const dropped: CarriedParcel = {
    orderId: orderDropped.id,
    townId: orderDropped.townId,
    townName: orderDropped.townName,
    recipient: orderDropped.recipient,
    potionId: orderDropped.potionId,
    potionName: orderDropped.potionName,
    reinforced: true,
    potionCount: 1,
    slot: 'rack',
  };

  const result = cancelUndeliveredOrdersOnSleep({
    day: 2,
    completedDeliveriesCount: 3,
    nextOrderSequence: 4,
    previousDeliveries: day1Orders,
    activeContractOrderIds: [orderHand.id, orderDropped.id, orderBenchOnly.id],
    carriedParcels: [carriedHand],
    craftedPotions: potionsBeforeSleep,
    packingBenchPotions: [orderBenchOnly.potionId],
    droppedParcel: dropped,
    stolenParcel: null,
  });

  assert.deepEqual(result.activeContractOrderIds, []);
  assert.equal(result.activeContractOrderId, null);
  assert.deepEqual(result.carriedParcels, []);
  assert.deepEqual(result.packedBoxes, createEmptyPackedBoxes());
  assert.deepEqual(result.packingBenchPotions, []);
  assert.equal(result.droppedParcel, null);
  assert.equal(result.stolenParcel, null);
  assert.equal(result.droppedBoxTownId, null);
  assert.equal(result.thiefStolenTownId, null);
  assert.equal(result.canceledOrderCount, 3);
  assert.equal(result.refundedPotionCount, 4);
  assert.equal(result.craftedPotions[orderHand.potionId], 2);
  assert.equal(
    result.craftedPotions[orderDropped.potionId],
    1 + 1 + (orderBenchOnly.potionId === orderDropped.potionId ? 1 : 0)
  );
  if (orderBenchOnly.potionId !== orderHand.potionId && orderBenchOnly.potionId !== orderDropped.potionId) {
    assert.equal(result.craftedPotions[orderBenchOnly.potionId], 1);
  }
  assert.equal(result.deliveries.length, 3);
  assert.ok(result.deliveries.every((d) => d.orderNumber >= 4 && !d.delivered));
  assert.ok(result.nextOrderSequence >= 7);

  const engineSrc = fs.readFileSync(
    fileURLToPath(new URL('./engine.ts', import.meta.url)),
    'utf8'
  );
  assert.ok(engineSrc.includes('this.resetForNewDay(true, false);'));
  assert.ok(engineSrc.includes('const dawnCanceled = cancelUndeliveredOrdersOnSleep('));
});

test('urgent orders never spawn on Day 1, show hour deadlines from Day 2+, freeze accepted HH:MM, and match simplified scroll layouts', () => {
  // 1. Day 1 must NEVER generate 'entrega urgente' (deterministic + random across full RNG range)
  const day1 = createOrdersForDay(1, 1);
  assert.ok(day1.every((o) => o.tag !== 'entrega urgente'));
  for (let step = 0; step < 20; step++) {
    const r = step / 20;
    const randDay1 = generateRandomDeliveryOrder(step + 1, () => r, undefined, { day: 1 });
    assert.notEqual(randDay1.tag, 'entrega urgente');
    assert.equal(getOrderUrgentDeadlineHours(randDay1), null);
  }

  // 2. Day 2+ produces 'entrega urgente' with 3-hour deadline & exact PT/EN deadline text
  const day2 = createOrdersForDay(2, 4);
  const urgentDay2 = day2.find((o) => o.tag === 'entrega urgente');
  assert.ok(urgentDay2, 'Day 2 should include an urgent order');
  assert.equal(getOrderUrgentDeadlineHours(urgentDay2), 3);
  assert.equal(formatOrderUrgentDeadlineText(3, 'pt-BR'), 'entregue em até 3 horas');
  assert.equal(formatOrderUrgentDeadlineText(3, 'en'), 'deliver within 3 hours');
  assert.equal(
    formatOrderTagWithDeadline(urgentDay2, 'pt-BR'),
    'entrega urgente - entregue em até 3 horas'
  );
  assert.equal(
    formatOrderTagWithDeadline(urgentDay2, 'en'),
    'urgent delivery - deliver within 3 hours'
  );
  const nonUrgent = day1[0];
  assert.equal(formatOrderTagWithDeadline(nonUrgent, 'pt-BR'), nonUrgent.tag);

  // 3. Accepting an order freezes acceptedAtHour & acceptedAtText and computes 3-hour deadline clock
  const accepted = selectOrderContracts(
    urgentDay2.id,
    [],
    day2,
    [],
    null,
    true,
    2,
    'pt-BR',
    18.5
  );
  assert.equal(accepted.ok, true);
  assert.equal(urgentDay2.acceptedAtHour, 18.5);
  assert.equal(urgentDay2.acceptedAtText, '18:30');
  assert.equal(formatOrderAcceptedTime(urgentDay2), '18:30');
  assert.equal(formatOrderUrgentDeadlineClock(urgentDay2), '21:30');

  // Re-selecting the already active contract at a later hour must NOT overwrite the saved timestamp
  const reselected = selectOrderContracts(
    urgentDay2.id,
    accepted.activeContractOrderIds,
    day2,
    [],
    null,
    true,
    2,
    'pt-BR',
    21.25
  );
  assert.equal(reselected.ok, true);
  assert.equal(urgentDay2.acceptedAtText, '18:30');

  // 4. Save sanitization normalizes urgentDeadlineHours to 3 & preserves frozen acceptedAtText, strips Day 1 legacy urgent tags
  const savedDay2 = sanitizeSerializableProgress({
    day: 2,
    hourFloat: 20.0,
    deliveries: day2,
    activeContractOrderIds: [urgentDay2.id],
  });
  assert.ok(savedDay2);
  const savedUrgent = savedDay2.deliveries.find((d) => d.id === urgentDay2.id);
  assert.ok(savedUrgent);
  assert.equal(savedUrgent.tag, 'entrega urgente');
  assert.equal(savedUrgent.urgentDeadlineHours, 3);
  assert.equal(savedUrgent.acceptedAtText, '18:30');
  assert.equal(savedUrgent.acceptedAtHour, 18.5);
  assert.equal(formatOrderUrgentDeadlineClock(savedUrgent), '21:30');
  const payload = buildFirestoreSavePayload('uid_order_scrolls', savedDay2);
  assert.ok(Object.keys(payload.snapshot).length <= 40);

  const legacyDay1Urgent = sanitizeSerializableProgress({
    day: 1,
    hourFloat: 18.0,
    deliveries: [{ ...day1[0], tag: 'entrega urgente' }],
  });
  assert.ok(legacyDay1Urgent);
  assert.notEqual(legacyDay1Urgent.deliveries[0].tag, 'entrega urgente');

  // Abandoning clears acceptance timestamp cleanly
  const abandoned = abandonOrderContract(
    urgentDay2.id,
    accepted.activeContractOrderIds,
    day2,
    createEmptyPotions(),
    []
  );
  assert.equal(abandoned.ok, true);
  assert.equal(urgentDay2.acceptedAtText, undefined);
  assert.equal(urgentDay2.acceptedAtHour, undefined);

  // 5. Verify simplified address & cleaned vertical layout in Mural & Delivery List components
  const boardSrc = fs.readFileSync(
    fileURLToPath(new URL('../components/CabinStationModal.tsx', import.meta.url)),
    'utf8'
  );
  assert.ok(boardSrc.includes('formatOrderTagWithDeadline(displayOrder, lang)'));
  assert.ok(boardSrc.includes("displayOrder.tag === 'entrega urgente'"));
  assert.ok(boardSrc.includes('getOrderHouseShortLabel(displayOrder, lang)'));
  assert.equal(boardSrc.includes("{en ? 'Spot' : 'Ponto'}:"), false);
  assert.equal(boardSrc.includes('Contrato Ativo'), false);
  assert.equal(boardSrc.includes('Active Contract'), false);
  assert.equal(boardSrc.includes("{en ? 'Cargo' : 'Carga'}:"), false);
  assert.equal(boardSrc.includes('Caixa lacrada ('), false);
  assert.equal(boardSrc.includes('Poção pronta ('), false);

  const listSrc = fs.readFileSync(
    fileURLToPath(new URL('../components/RetroOverlayModal.tsx', import.meta.url)),
    'utf8'
  );
  assert.equal(listSrc.includes('Carta de Entregas'), false);
  assert.equal(listSrc.includes('Contrato Ativo'), false);
  assert.equal(listSrc.includes('Active Contract'), false);
  assert.equal(listSrc.includes("{en ? 'Cargo' : 'Carga'}:"), false);
  assert.equal(listSrc.includes('({activeOrders.length}/{maxContracts})'), false);
  assert.equal(listSrc.includes('Caixa lacrada ('), false);
  assert.equal(listSrc.includes('Poção pronta ('), false);
  assert.equal(listSrc.includes('Poções na bolsa'), false);
  assert.equal(listSrc.includes('no Caldeirão da cabana'), false);
  assert.equal(listSrc.includes("{en ? 'Drop Spot' : 'Local'}:"), false);
  assert.ok(listSrc.includes('Pedido aceito às ${acceptedTime}'));
  assert.ok(listSrc.includes('formatOrderUrgentDeadlineText(ordUrgentHours, lang)'));
  assert.ok(listSrc.includes('formatOrderTagWithDeadline(inspectedOrder, lang)'));
  assert.ok(listSrc.includes("inspectedOrder.tag === 'entrega urgente'"));

  const stampSrc = fs.readFileSync(
    fileURLToPath(new URL('../components/OrderStampCutscene.tsx', import.meta.url)),
    'utf8'
  );
  assert.ok(stampSrc.includes("ord.tag === 'entrega urgente'"));
  assert.equal(stampSrc.includes('Contrato Ativo'), false);
  assert.equal(stampSrc.includes("{en ? 'Cargo' : 'Carga'}:"), false);
  assert.equal(stampSrc.includes('Caixa lacrada ('), false);

  // 6. 'frasco frágil' never spawns, legacy saves migrate cleanly, and 'CORRENDO NAS PATINHAS' HUD banner is removed
  for (let d = 1; d <= 7; d++) {
    const nightOrders = createOrdersForDay(d, d * 3);
    assert.ok(nightOrders.every((o) => (o.tag as string) !== 'frasco frágil'));
  }
  for (let step = 0; step < 20; step++) {
    const randOrder = generateRandomDeliveryOrder(step + 1, () => step / 20, undefined, { day: 3 });
    assert.notEqual(randOrder.tag as string, 'frasco frágil');
  }
  const legacyFragileSave = sanitizeSerializableProgress({
    day: 2,
    hourFloat: 19.0,
    deliveries: [{ ...day2[0], tag: 'frasco frágil' as unknown as (typeof day2)[number]['tag'] }],
  });
  assert.ok(legacyFragileSave);
  assert.notEqual(legacyFragileSave.deliveries[0].tag as string, 'frasco frágil');

  const hudSrc = fs.readFileSync(
    fileURLToPath(new URL('../components/GameHud.tsx', import.meta.url)),
    'utf8'
  );
  assert.equal(hudSrc.includes('CORRENDO NAS PATINHAS'), false);
  assert.equal(hudSrc.includes('RUNNING ON LEGS'), false);
});

test('independent per-town reputation affects payouts, recovers faster on deliveries than shop buys, and persists within Firestore 40-key limit', async () => {
  const {
    adjustTownReputation,
    computeStampCutsceneTimeline,
    computeUrgentRemainingHours,
    createInitialTownReputation,
    createOrderHistoryEntry,
    formatUrgentRemainingShort,
    getTownReputationPayoutMultiplier,
    getTownReputationStatus,
    isUrgentOrderExpired,
    REP_DELIVERY_SUCCESS,
    REP_FAILED_ORDER,
    REP_SHOP_PURCHASE,
    REP_WRONG_DELIVERY,
    STAMP_HOLD_AFTER_LAST_MS,
  } = await import('./townReputation');
  const { computeTownCrystalPoses, isUvInsideDiamond } = await import('./townCrystals');
  const { getOrderTagLabel } = await import('./i18n');

  // 1. Independent per-town reputation & payout scaling
  let rep = createInitialTownReputation();
  assert.equal(rep.mushroom_skylight, 100);
  assert.equal(rep.mirror_bridge, 100);
  assert.equal(rep.willow_root, 100);
  assert.ok(REP_DELIVERY_SUCCESS > REP_SHOP_PURCHASE);
  assert.ok(REP_SHOP_PURCHASE > 0);
  assert.ok(REP_WRONG_DELIVERY < 0);
  assert.ok(REP_FAILED_ORDER < 0);

  // Drop only mushroom_skylight reputation via failed order + wrong delivery
  rep = adjustTownReputation(rep, 'mushroom_skylight', REP_FAILED_ORDER).next;
  rep = adjustTownReputation(rep, 'mushroom_skylight', REP_WRONG_DELIVERY).next;
  rep = adjustTownReputation(rep, 'mushroom_skylight', REP_FAILED_ORDER).next;
  assert.equal(rep.mushroom_skylight, 60);
  assert.equal(rep.mirror_bridge, 100);
  assert.equal(rep.willow_root, 100);

  const sampleMushroomOrder = createOrdersForDay(2, 10).find(
    (o) => o.townId === 'mushroom_skylight'
  )!;
  const sampleMirrorOrder = createOrdersForDay(2, 10).find((o) => o.townId === 'mirror_bridge')!;
  const upgrades = createInitialUpgrades();
  const fullPayout = computeDeliveryReward(sampleMushroomOrder, upgrades, 'pt-BR', createInitialTownReputation());
  const lowerPayout = computeDeliveryReward(sampleMushroomOrder, upgrades, 'pt-BR', rep);
  assert.ok(lowerPayout.coins < fullPayout.coins);
  assert.ok(lowerPayout.coins >= 8 && fullPayout.coins <= 100);
  assert.ok(getTownReputationPayoutMultiplier(60) < getTownReputationPayoutMultiplier(100));

  // Unrelated town payout stays untouched
  const mirrorFull = computeDeliveryReward(sampleMirrorOrder, upgrades, 'pt-BR', createInitialTownReputation());
  const mirrorCurrent = computeDeliveryReward(sampleMirrorOrder, upgrades, 'pt-BR', rep);
  assert.equal(mirrorCurrent.coins, mirrorFull.coins);

  // Recover via shop purchase (smaller) and completed delivery (larger)
  const afterShop = adjustTownReputation(rep, 'mushroom_skylight', REP_SHOP_PURCHASE).next;
  assert.equal(afterShop.mushroom_skylight, 64);
  const afterDelivery = adjustTownReputation(afterShop, 'mushroom_skylight', REP_DELIVERY_SUCCESS).next;
  assert.equal(afterDelivery.mushroom_skylight, 76);
  assert.equal(getTownReputationStatus(90, 'pt-BR').tier, 'high');
  assert.equal(getTownReputationStatus(15, 'en').tier, 'low');

  // 2. Urgent 3-hour deadline expiration including midnight wrap-around
  const urgentLate = {
    tag: 'entrega urgente' as const,
    delivered: false,
    acceptedAtHour: 23.0,
    urgentDeadlineHours: 3,
  };
  assert.equal(formatOrderUrgentDeadlineClock(urgentLate), '02:00');
  const remMid = computeUrgentRemainingHours(urgentLate, 1.25); // 01:15 -> 2.25h elapsed, 0.75h left
  assert.ok(remMid !== null && Math.abs(remMid - 0.75) < 0.01);
  assert.equal(isUrgentOrderExpired(urgentLate, 1.25), false);
  assert.equal(formatUrgentRemainingShort(remMid!, 'pt-BR'), 'restam 45m');
  assert.equal(formatUrgentRemainingShort(remMid!, 'en'), '45m left');
  assert.equal(isUrgentOrderExpired(urgentLate, 2.05), true); // 02:03 -> > 3h elapsed

  // 3. Sequential multi-order stamp cutscene timing (one-by-one + short post-stamp hold)
  const singleTimeline = computeStampCutsceneTimeline(1);
  assert.equal(singleTimeline.stampStartMs.length, 1);
  assert.equal(singleTimeline.fadeStartMs - singleTimeline.lastStampFinishMs, STAMP_HOLD_AFTER_LAST_MS);
  assert.ok(STAMP_HOLD_AFTER_LAST_MS >= 700 && STAMP_HOLD_AFTER_LAST_MS <= 1400);

  const multiTimeline = computeStampCutsceneTimeline(3);
  assert.equal(multiTimeline.stampStartMs.length, 3);
  assert.ok(multiTimeline.stampStartMs[1] > multiTimeline.stampStartMs[0]);
  assert.ok(multiTimeline.stampStartMs[2] > multiTimeline.stampStartMs[1]);
  assert.equal(multiTimeline.fadeStartMs - multiTimeline.lastStampFinishMs, STAMP_HOLD_AFTER_LAST_MS);

  // 4. Order history + reputation persistence within Firestore <= 40 top-level snapshot keys
  const historyEntry = createOrderHistoryEntry(sampleMushroomOrder, lowerPayout.coins, 2, '20:15');
  const sanitized = sanitizeSerializableProgress({
    day: 2,
    hourFloat: 20.5,
    bestiary: {
      unlocked: true,
      discoveredIds: [],
      lastPage: 0,
      townReputation: afterDelivery,
      orderHistory: [historyEntry],
    },
  });
  assert.ok(sanitized);
  assert.equal(sanitized.bestiary?.townReputation?.mushroom_skylight, 76);
  assert.equal(sanitized.bestiary?.orderHistory?.length, 1);
  assert.equal(sanitized.bestiary?.orderHistory?.[0].coinsEarned, lowerPayout.coins);
  const firestorePayload = buildFirestoreSavePayload('uid_reputation_test', sanitized);
  assert.ok(Object.keys(firestorePayload.snapshot).length <= 40);

  // 5. 3D diamond town crystals: clustered at rest -> levitating side-by-side + strict diamond clipping check
  const restPoses = computeTownCrystalPoses(0, 0);
  const floatPoses = computeTownCrystalPoses(1, 0);
  assert.ok(floatPoses.mushroom_skylight.y > restPoses.mushroom_skylight.y + 0.45);
  assert.ok(floatPoses.mirror_bridge.y > restPoses.mirror_bridge.y + 0.45);
  assert.ok(floatPoses.willow_root.y > restPoses.willow_root.y + 0.45);
  assert.ok(floatPoses.mushroom_skylight.x < floatPoses.mirror_bridge.x);
  assert.ok(floatPoses.willow_root.x > floatPoses.mirror_bridge.x);
  assert.equal(isUvInsideDiamond(0.5, 0.5), true);
  assert.equal(isUvInsideDiamond(0.05, 0.05), false); // corners outside diamond are strictly excluded
  assert.equal(canDirectTapCabinProp('town_crystals'), false);

  // 6. Stamp cutscene runs once without looping on HUD updates, queues sequentially, and never leaves a box at house door
  const cutsceneSrc = fs.readFileSync(
    fileURLToPath(new URL('../components/OrderStampCutscene.tsx', import.meta.url)),
    'utf8'
  );
  assert.ok(cutsceneSrc.includes('processedEventIdsRef'));
  assert.ok(cutsceneSrc.includes('}, [eventId, timeline]);'));
  assert.equal(cutsceneSrc.includes('}, [event, timeline]);'), false);

  const engineSrc = fs.readFileSync(
    fileURLToPath(new URL('./engine.ts', import.meta.url)),
    'utf8'
  );
  assert.ok(engineSrc.includes('private orderStampQueue: OrderStampEvent[] = [];'));
  assert.ok(engineSrc.includes('private processedOrderStampIds = new Set<number>();'));
  assert.ok(engineSrc.includes('activeOrderStampEvent: this.activeOrderStampEvent,'));
  assert.equal(engineSrc.includes('recentlyDeliveredSpots'), false);
  assert.ok(engineSrc.includes('vis.parcel.visible = false;'));

  const townBuilderSrc = fs.readFileSync(
    fileURLToPath(new URL('./townBuilder.ts', import.meta.url)),
    'utf8'
  );
  assert.equal(townBuilderSrc.includes('parcelBody'), false);
  assert.equal(
    getOrderTagLabel('frasco frágil' as unknown as 'receita pura', 'pt-BR'),
    'receita pura'
  );
  assert.equal(
    getOrderTagLabel('frasco frágil' as unknown as 'receita pura', 'en'),
    'pure recipe'
  );
});

test('3-day structured tutorial covers core mechanics, order restrictions, and Day 2 lantern upgrade with Firestore persistence', () => {
  assert.equal(TUTORIAL_MAX_DAYS, 3);

  const dayOrders = {
    1: createOrdersForDay(1, 1),
    2: createOrdersForDay(2, 4),
    3: createOrdersForDay(3, 8),
  } as const;

  const d1Order = dayOrders[1][0];
  const d1Town = TOWN_CENTER_BY_ID[d1Order.townId];
  const d2Order =
    dayOrders[2].find((o) => o.tag === 'entrega urgente' && o.townId === 'mushroom_skylight') ??
    dayOrders[2][0];
  const d3Order = dayOrders[3][0];

  const makeBase = (overrides: Partial<DailyTutorialEvalInput> = {}): DailyTutorialEvalInput => ({
    day: 1,
    hourFloat: 16.0,
    tutorialCompleted: false,
    tutorialProgress: createInitialTutorialProgress(),
    hasPolaroidCamera: false,
    hasBestiaryKit: false,
    hasRecipeBook: false,
    hasWateringCan: false,
    hasRaincoat: false,
    wearingRaincoat: false,
    cabinHearthLit: true,
    sticksCarried: 0,
    shedSticks: 0,
    ingredients: createEmptyIngredients(),
    craftedPotions: createEmptyPotions(),
    shelfPotions: createEmptyPotions(),
    packedBoxes: createEmptyPackedBoxes(),
    gardenBeds: createInitialGardenBeds(),
    cauldronIngredients: [],
    packingBenchPotionId: null,
    activeContractOrderId: null,
    deliveries: dayOrders[1].map((o) => ({ ...o })),
    equippedIngredientId: null,
    equippedPotionId: null,
    holdingEmptyFlask: false,
    isCarryingBox: false,
    isMounted: false,
    dragonflyHydratedToday: false,
    polaroidShotsCount: 0,
    playerX: 0,
    playerZ: 0,
    ...overrides,
  });

  for (const lang of ['pt-BR', 'en'] as const) {
    const collectedBodies: string[] = [];
    const checkStep = (view: ReturnType<typeof evaluateDailyTutorialState>, expectedId: string) => {
      assert.ok(view, `expected step ${expectedId} in ${lang}`);
      assert.equal(view.stepId, expectedId);
      assert.equal(view.totalDays, 3);
      assert.equal(view.dayLabel, lang === 'en' ? `TUTORIAL - DAY ${view.tutorialDay}/3` : `TUTORIAL - DIA ${view.tutorialDay}/3`);
      assert.equal(view.body.includes('\n'), false, `step ${expectedId} must stay a single paragraph`);
      assert.ok(
        view.body.length <= 195,
        `step ${expectedId} (${lang}) should stay concise (<= 4-5 lines), got ${view.body.length} chars`
      );
      collectedBodies.push(view.body);
      const touchBody = adaptControlPromptText(view.body, 'touch', lang);
      assert.doesNotMatch(touchBody, /\[Ctrl\]|\[Shift\]|\[X\]|\[Z\]|\[Q\]|\[R\]/);
      return view;
    };

    // Day 1 (13 single-action steps with exact ingredient -> order #1 -> potion flow)
    const d1StudyKit = checkStep(evaluateDailyTutorialState(makeBase(), lang), 'd1_study_kit');
    if (lang === 'pt-BR') {
      assert.equal(
        d1StudyKit.body,
        'Pegue a câmera, o bestiário e o livro de receitas na mesa da cabana.'
      );
    } else {
      assert.equal(
        d1StudyKit.body,
        'Pick up the camera, bestiary, and recipe book on the cabin desk.'
      );
    }

    const d1ForageFull = checkStep(
      evaluateDailyTutorialState(
        makeBase({ hasPolaroidCamera: true, hasBestiaryKit: true, hasRecipeBook: true }),
        lang
      ),
      'd1_forage_exact'
    );
    if (lang === 'pt-BR') {
      assert.match(d1ForageFull.body, /1 Flor-de-Orvalho/);
      assert.match(d1ForageFull.body, /1 Cogumelo Vidro/);
    } else {
      assert.match(d1ForageFull.body, /1 Dewflower/);
      assert.match(d1ForageFull.body, /1 Glass Mushroom/);
    }

    // Holding only 1 of the 2 required ingredients keeps step on d1_forage_exact and asks for the remaining exact item
    const d1ForagePartial = checkStep(
      evaluateDailyTutorialState(
        makeBase({
          hasPolaroidCamera: true,
          hasBestiaryKit: true,
          hasRecipeBook: true,
          ingredients: { ...createEmptyIngredients(), flor_orvalho: 1 },
        }),
        lang
      ),
      'd1_forage_exact'
    );
    if (lang === 'pt-BR') {
      assert.match(d1ForagePartial.body, /1 Cogumelo Vidro/);
    } else {
      assert.match(d1ForagePartial.body, /1 Glass Mushroom/);
    }

    // Holding both exact ingredients advances to standalone hearth step (split from dusk rest)
    checkStep(
      evaluateDailyTutorialState(
        makeBase({
          hasPolaroidCamera: true,
          hasBestiaryKit: true,
          hasRecipeBook: true,
          ingredients: { ...createEmptyIngredients(), flor_orvalho: 1, cogumelo_vidro: 1 },
        }),
        lang
      ),
      'd1_hearth'
    );

    // After tending the hearth, separate step asks to rest on the bed until dusk
    const hearthDoneProgress = {
      ...createInitialTutorialProgress(),
      flags: { ...createInitialTutorialProgress().flags, tendedHearthOrWood: true },
    };
    checkStep(
      evaluateDailyTutorialState(
        makeBase({
          hasPolaroidCamera: true,
          hasBestiaryKit: true,
          hasRecipeBook: true,
          ingredients: { ...createEmptyIngredients(), flor_orvalho: 1, cogumelo_vidro: 1 },
          cabinHearthLit: true,
          tutorialProgress: hearthDoneProgress,
        }),
        lang
      ),
      'd1_wait_dusk'
    );

    // At dusk, Order Board step explicitly names Order #1 and the matching potion/ingredients
    const d1BoardStep = checkStep(
      evaluateDailyTutorialState(
        makeBase({
          hasPolaroidCamera: true,
          hasBestiaryKit: true,
          hasRecipeBook: true,
          ingredients: { ...createEmptyIngredients(), flor_orvalho: 1, cogumelo_vidro: 1 },
          tutorialProgress: hearthDoneProgress,
          hourFloat: 19.2,
        }),
        lang
      ),
      'd1_order_board'
    );
    if (lang === 'pt-BR') {
      assert.match(d1BoardStep.body, /Pedido #1/);
      assert.match(d1BoardStep.body, /Elixir de Orvalho/);
      assert.match(d1BoardStep.body, /1 Flor-de-Orvalho e 1 Cogumelo Vidro/);
    } else {
      assert.match(d1BoardStep.body, /Order #1/);
      assert.match(d1BoardStep.body, /Dew Elixir/);
      assert.match(d1BoardStep.body, /1 Dewflower and 1 Glass Mushroom/);
    }

    // Accepting Order #1 directs brewing those exact ingredients in the cauldron
    const d1BrewStep = checkStep(
      evaluateDailyTutorialState(
        makeBase({
          hasPolaroidCamera: true,
          hasBestiaryKit: true,
          hasRecipeBook: true,
          hourFloat: 19.2,
          activeContractOrderId: d1Order.id,
        }),
        lang
      ),
      'd1_brew_cauldron'
    );
    if (lang === 'pt-BR') {
      assert.match(d1BrewStep.body, /1 Flor-de-Orvalho e 1 Cogumelo Vidro/);
      assert.match(d1BrewStep.body, /Elixir de Orvalho/);
    } else {
      assert.match(d1BrewStep.body, /1 Dewflower and 1 Glass Mushroom/);
      assert.match(d1BrewStep.body, /Dew Elixir/);
    }

    // Separate step once cauldron mix is ready: bottle with Empty Flask
    checkStep(
      evaluateDailyTutorialState(
        makeBase({
          hasPolaroidCamera: true,
          hasBestiaryKit: true,
          hasRecipeBook: true,
          hourFloat: 19.2,
          activeContractOrderId: d1Order.id,
          cauldronIngredients: ['flor_orvalho', 'cogumelo_vidro'],
        }),
        lang
      ),
      'd1_bottle_potion'
    );

    // Separate step once bottled: seal on Packing Bench
    checkStep(
      evaluateDailyTutorialState(
        makeBase({
          hasPolaroidCamera: true,
          hasBestiaryKit: true,
          hasRecipeBook: true,
          hourFloat: 19.2,
          activeContractOrderId: d1Order.id,
          craftedPotions: { ...createEmptyPotions(), [d1Order.potionId]: 1 },
        }),
        lang
      ),
      'd1_pack_box'
    );

    // Separate steps for grabbing raincoat from rack vs equipping it in backpack
    checkStep(
      evaluateDailyTutorialState(
        makeBase({
          hasPolaroidCamera: true,
          hasBestiaryKit: true,
          hasRecipeBook: true,
          hourFloat: 19.2,
          activeContractOrderId: d1Order.id,
          packedBoxes: { ...createEmptyPackedBoxes(), [d1Order.townId]: 1 },
        }),
        lang
      ),
      'd1_grab_raincoat'
    );
    checkStep(
      evaluateDailyTutorialState(
        makeBase({
          hasPolaroidCamera: true,
          hasBestiaryKit: true,
          hasRecipeBook: true,
          hourFloat: 19.2,
          activeContractOrderId: d1Order.id,
          packedBoxes: { ...createEmptyPackedBoxes(), [d1Order.townId]: 1 },
          hasRaincoat: true,
          wearingRaincoat: false,
        }),
        lang
      ),
      'd1_wear_raincoat'
    );
    checkStep(
      evaluateDailyTutorialState(
        makeBase({
          hasPolaroidCamera: true,
          hasBestiaryKit: true,
          hasRecipeBook: true,
          hourFloat: 19.2,
          activeContractOrderId: d1Order.id,
          packedBoxes: { ...createEmptyPackedBoxes(), [d1Order.townId]: 1 },
          hasRaincoat: true,
          wearingRaincoat: true,
        }),
        lang
      ),
      'd1_fly_town'
    );
    checkStep(
      evaluateDailyTutorialState(
        makeBase({
          hasPolaroidCamera: true,
          hasBestiaryKit: true,
          hasRecipeBook: true,
          hourFloat: 19.2,
          activeContractOrderId: d1Order.id,
          packedBoxes: { ...createEmptyPackedBoxes(), [d1Order.townId]: 1 },
          hasRaincoat: true,
          wearingRaincoat: true,
          playerX: d1Town.x,
          playerZ: d1Town.z,
        }),
        lang
      ),
      'd1_deliver'
    );
    assert.equal(
      checkStep(
        evaluateDailyTutorialState(
          makeBase({
            hasPolaroidCamera: true,
            hasBestiaryKit: true,
            hasRecipeBook: true,
            hourFloat: 20.5,
            deliveries: dayOrders[1].map((o, i) => ({ ...o, delivered: i === 0 })),
          }),
          lang
        ),
        'd1_sleep_finish'
      ).readyToSleep,
      true
    );

    // Even when slot 0 is replenished after delivery, orderHistory records Day 1 completion -> d1_sleep_finish
    checkStep(
      evaluateDailyTutorialState(
        makeBase({
          hasPolaroidCamera: true,
          hasBestiaryKit: true,
          hasRecipeBook: true,
          hourFloat: 20.6,
          deliveries: createOrdersForDay(1, 2),
          orderHistory: [
            createOrderHistoryEntry(
              d1Order,
              computeDeliveryReward(d1Order, createInitialUpgrades(), lang, createInitialTownReputation()).coins,
              1,
              '20:15'
            ),
          ],
        }),
        lang
      ),
      'd1_sleep_finish'
    );

    // Day 2: Harvest/Plant/Water beds + Hydrate Dragonfly -> Rest until dusk -> Urgent order in Mushroom Skylight + 1st Lantern Atelier upgrade + Sleep
    assert.equal(d2Order.tag, 'entrega urgente');
    assert.equal(d2Order.townId, 'mushroom_skylight');
    const d2Base = makeBase({
      day: 2,
      hourFloat: 16.0,
      tutorialCompleted: true,
      tutorialProgress: { ...createInitialTutorialProgress(), completedDays: [1] },
      hasPolaroidCamera: true,
      hasBestiaryKit: true,
      hasRecipeBook: true,
      deliveries: dayOrders[2].map((o) => ({ ...o })),
    });
    // Step 1: Harvest ripe bed first to clear space and get seedlings
    checkStep(evaluateDailyTutorialState(d2Base, lang), 'd2_harvest_bed');
    // Step 2: Plant in empty bed
    const d2EmptyBeds = createInitialGardenBeds().map((b, i) =>
      i === 0 ? { ...b, stage: 'empty' as const, ingredientId: null } : b
    );
    checkStep(
      evaluateDailyTutorialState(
        {
          ...d2Base,
          gardenBeds: d2EmptyBeds,
          ingredients: { ...createEmptyIngredients(), flor_orvalho: 2 },
        },
        lang
      ),
      'd2_plant_seed'
    );
    // Step 3: Grab watering can if not held yet
    const d2PlantedDryBeds = createInitialGardenBeds().map((b, i) =>
      i === 0 ? { ...b, stage: 'planted_dry' as const, ingredientId: 'flor_orvalho' as const } : b
    );
    checkStep(
      evaluateDailyTutorialState(
        { ...d2Base, gardenBeds: d2PlantedDryBeds, hasWateringCan: false },
        lang
      ),
      'd2_grab_watering_can'
    );
    // Step 4: Water the planted bed (warns about +1 extra day without watering)
    const d2WaterStep = checkStep(
      evaluateDailyTutorialState(
        { ...d2Base, gardenBeds: d2PlantedDryBeds, hasWateringCan: true, wateringCanWater: 4 },
        lang
      ),
      'd2_water_plant'
    );
    assert.match(d2WaterStep.body, lang === 'en' ? /1 extra day/i : /1 dia a mais/i);

    // Step 5: Draw water from the well for the dragonfly
    const d2GrowingBeds = createInitialGardenBeds().map((b, i) =>
      i === 0
        ? { ...b, stage: 'growing' as const, watered: true, ingredientId: 'flor_orvalho' as const }
        : b
    );
    checkStep(
      evaluateDailyTutorialState(
        {
          ...d2Base,
          gardenBeds: d2GrowingBeds,
          hasWateringCan: true,
          wellBucketState: 'top_empty',
        },
        lang
      ),
      'd2_draw_well_water'
    );
    // Step 6: Hydrate dragonfly with full bucket (warns that without water it cannot run/fly faster)
    const d2HydrateStep = checkStep(
      evaluateDailyTutorialState(
        {
          ...d2Base,
          gardenBeds: d2GrowingBeds,
          hasWateringCan: true,
          wellBucketState: 'in_hand_full',
        },
        lang
      ),
      'd2_hydrate_dragonfly'
    );
    assert.match(
      d2HydrateStep.body,
      lang === 'en' ? /run or fly faster/i : /correr ou voar mais rápido/i
    );
    // Return empty bucket if still holding it
    checkStep(
      evaluateDailyTutorialState(
        {
          ...d2Base,
          gardenBeds: d2GrowingBeds,
          dragonflyHydratedToday: true,
          wellBucketState: 'in_hand_empty',
        },
        lang
      ),
      'd2_return_bucket'
    );
    // Step 7: Only after planting+watering and hydrating dragonfly, advance to wait_dusk
    checkStep(
      evaluateDailyTutorialState(
        {
          ...d2Base,
          gardenBeds: d2GrowingBeds,
          dragonflyHydratedToday: true,
          wellBucketState: 'top_empty',
        },
        lang
      ),
      'd2_wait_dusk'
    );
    checkStep(
      evaluateDailyTutorialState({ ...d2Base, hourFloat: 19.2 }, lang),
      'd2_accept_urgent'
    );
    checkStep(
      evaluateDailyTutorialState(
        { ...d2Base, hourFloat: 19.3, activeContractOrderId: d2Order.id },
        lang
      ),
      'd2_brew_order'
    );
    checkStep(
      evaluateDailyTutorialState(
        {
          ...d2Base,
          hourFloat: 19.4,
          activeContractOrderId: d2Order.id,
          craftedPotions: { ...createEmptyPotions(), [d2Order.potionId]: 1 },
        },
        lang
      ),
      'd2_pack_order'
    );
    checkStep(
      evaluateDailyTutorialState(
        {
          ...d2Base,
          hourFloat: 19.5,
          activeContractOrderId: d2Order.id,
          packedBoxes: { ...createEmptyPackedBoxes(), [d2Order.townId]: 1 },
        },
        lang
      ),
      'd2_deliver_urgent'
    );
    const d2NeedLantern = checkStep(
      evaluateDailyTutorialState(
        {
          ...d2Base,
          hourFloat: 20.5,
          lanternLevel: 0,
          deliveries: dayOrders[2].map((o) => (o.id === d2Order.id ? { ...o, delivered: true } : { ...o })),
        },
        lang
      ),
      'd2_buy_lantern_upgrade'
    );
    assert.equal(d2NeedLantern.readyToSleep, false);

    const d2Finish = checkStep(
      evaluateDailyTutorialState(
        {
          ...d2Base,
          hourFloat: 20.6,
          lanternLevel: 1,
          deliveries: dayOrders[2].map((o) => (o.id === d2Order.id ? { ...o, delivered: true } : { ...o })),
        },
        lang
      ),
      'd2_sleep_finish'
    );
    assert.equal(d2Finish.readyToSleep, true);

    // Day 3: Well hydration, Stealth/Polaroid/Bestiary, Town Crystals, Order List/Map/Recipe Book, Night delivery & Finish
    const d3Base = makeBase({
      day: 3,
      hourFloat: 16.0,
      tutorialCompleted: true,
      tutorialProgress: { ...createInitialTutorialProgress(), completedDays: [1, 2] },
      hasPolaroidCamera: true,
      hasBestiaryKit: true,
      hasRecipeBook: true,
      deliveries: dayOrders[3].map((o) => ({ ...o })),
    });
    checkStep(evaluateDailyTutorialState(d3Base, lang), 'd3_well_hydrate');
    checkStep(
      evaluateDailyTutorialState({ ...d3Base, dragonflyHydratedToday: true }, lang),
      'd3_polaroid_bestiary'
    );
    checkStep(
      evaluateDailyTutorialState(
        { ...d3Base, dragonflyHydratedToday: true, polaroidShotsCount: 1 },
        lang
      ),
      'd3_town_crystals'
    );
    checkStep(
      evaluateDailyTutorialState(
        {
          ...d3Base,
          dragonflyHydratedToday: true,
          polaroidShotsCount: 1,
          tutorialProgress: {
            ...d3Base.tutorialProgress,
            flags: { ...d3Base.tutorialProgress.flags, inspectedTownCrystals: true },
          },
        },
        lang
      ),
      'd3_wait_dusk'
    );
    checkStep(
      evaluateDailyTutorialState({ ...d3Base, hourFloat: 19.2 }, lang),
      'd3_accept_order'
    );
    checkStep(
      evaluateDailyTutorialState(
        { ...d3Base, hourFloat: 19.3, activeContractOrderId: d3Order.id },
        lang
      ),
      'd3_brew_order'
    );
    checkStep(
      evaluateDailyTutorialState(
        {
          ...d3Base,
          hourFloat: 19.4,
          activeContractOrderId: d3Order.id,
          craftedPotions: { ...createEmptyPotions(), [d3Order.potionId]: 1 },
        },
        lang
      ),
      'd3_pack_order'
    );
    checkStep(
      evaluateDailyTutorialState(
        {
          ...d3Base,
          hourFloat: 19.5,
          activeContractOrderId: d3Order.id,
          packedBoxes: { ...createEmptyPackedBoxes(), [d3Order.townId]: 1 },
        },
        lang
      ),
      'd3_deliver_order'
    );
    const d3Finish = checkStep(
      evaluateDailyTutorialState(
        {
          ...d3Base,
          hourFloat: 20.5,
          deliveries: dayOrders[3].map((o, i) => ({ ...o, delivered: i === 0 })),
        },
        lang
      ),
      'd3_sleep_finish'
    );
    assert.equal(d3Finish.readyToSleep, true);
    assert.ok(d3Finish.rewardHint);

    // Day 4+ has no active tutorial overlay
    assert.equal(evaluateDailyTutorialState({ ...d3Base, day: 4 }, lang), null);

    // Verify all core mechanics appear across the 3 days
    const allText = collectedBodies.join(' ');
    for (const token of [
      /\[Z\]/,
      /\[Q\]/,
      /\[X\]/,
      /\[Ctrl\]/,
      /\[Shift\]/,
      /\[1\]/,
      /\[2\]/,
      /\[3\]/,
      /\[4\]/,
    ]) {
      assert.match(allText, token);
    }
  }

  // Order restrictions during tutorial Days 1-3 vs unlocked from Day 4 onward
  const d1Restrict = getTutorialOrderRestriction({
    day: 1,
    tutorialProgress: createInitialTutorialProgress(),
    deliveries: dayOrders[1],
  });
  assert.equal(d1Restrict.restricted, true);
  assert.equal(d1Restrict.targetOrderId, d1Order.id);
  assert.equal(d1Restrict.deliveredToday, false);

  const d1AfterDelivery = getTutorialOrderRestriction({
    day: 1,
    tutorialProgress: createInitialTutorialProgress(),
    deliveries: createOrdersForDay(1, 2),
    orderHistory: [
      createOrderHistoryEntry(
        d1Order,
        computeDeliveryReward(d1Order, createInitialUpgrades(), 'pt-BR', createInitialTownReputation()).coins,
        1,
        '20:15'
      ),
    ],
  });
  assert.equal(d1AfterDelivery.restricted, true);
  assert.equal(d1AfterDelivery.deliveredToday, true);
  assert.equal(d1AfterDelivery.targetOrderId, null);

  const d2Restrict = getTutorialOrderRestriction({
    day: 2,
    tutorialProgress: { ...createInitialTutorialProgress(), completedDays: [1] },
    deliveries: dayOrders[2],
  });
  assert.equal(d2Restrict.restricted, true);
  assert.equal(d2Restrict.targetOrderId, d2Order.id);

  const d4Restrict = getTutorialOrderRestriction({
    day: 4,
    tutorialProgress: { ...createInitialTutorialProgress(), completedDays: [1, 2, 3] },
    deliveries: dayOrders[3],
  });
  assert.equal(d4Restrict.restricted, false);
  assert.equal(d4Restrict.targetOrderId, null);

  // All 3 daily rewards grant once per day and persist cleanly within <= 40 Firestore keys
  let coins = 35; // player starting coins
  let cons = createInitialConsumables();
  let ings = createEmptyIngredients();
  let prog = createInitialTutorialProgress();

  // No delivery -> no reward
  assert.equal(
    grantTutorialDayReward({
      day: 1,
      deliveredCountToday: 0,
      barkCoins: coins,
      consumables: cons,
      ingredients: ings,
      tutorialProgress: prog,
      lang: 'pt-BR',
    }).granted,
    false
  );

  for (const d of [1, 2, 3] as const) {
    const res = grantTutorialDayReward({
      day: d,
      deliveredCountToday: 1,
      barkCoins: coins,
      consumables: cons,
      ingredients: ings,
      tutorialProgress: prog,
      lang: 'pt-BR',
    });
    assert.equal(res.granted, true);
    assert.equal(res.barkCoins, coins + TUTORIAL_DAY_REWARDS[d].coins);
    assert.ok(res.rewardSummaryText && res.rewardSummaryText.includes(`${d}/3`));
    coins = res.barkCoins;
    cons = res.consumables;
    ings = res.ingredients;
    prog = res.tutorialProgress;

    // Duplicate grant on the same day is blocked
    assert.equal(
      grantTutorialDayReward({
        day: d,
        deliveredCountToday: 2,
        barkCoins: coins,
        consumables: cons,
        ingredients: ings,
        tutorialProgress: prog,
        lang: 'pt-BR',
      }).granted,
      false
    );
  }
  assert.deepEqual(prog.completedDays, [1, 2, 3]);
  // Starting 35 + Day 1 order (30) + Day 1 reward (45) + Day 2 urgent order (34) = 144 >= 120 (Lantern upgrade 1 cost)
  const d1DeliveryCoins = computeDeliveryReward(d1Order, createInitialUpgrades(), 'pt-BR', createInitialTownReputation()).coins;
  const d2DeliveryCoins = computeDeliveryReward(d2Order, createInitialUpgrades(), 'pt-BR', createInitialTownReputation()).coins;
  assert.ok(35 + d1DeliveryCoins + TUTORIAL_DAY_REWARDS[1].coins + d2DeliveryCoins >= 120);

  // Day 4 grants no tutorial reward
  assert.equal(
    grantTutorialDayReward({
      day: 4,
      deliveredCountToday: 1,
      barkCoins: coins,
      consumables: cons,
      ingredients: ings,
      tutorialProgress: prog,
      lang: 'pt-BR',
    }).granted,
    false
  );

  // Legacy migration + Firestore <= 40 snapshot key check
  const migratedDay2 = sanitizeTutorialProgress(undefined, { day: 2, tutorialCompleted: true });
  assert.deepEqual(migratedDay2.completedDays, [1]);
  const migratedDay4 = sanitizeTutorialProgress(undefined, { day: 4, tutorialCompleted: true });
  assert.deepEqual(migratedDay4.completedDays, [1, 2, 3]);

  const sanitized = sanitizeSerializableProgress({
    day: 3,
    hourFloat: 18,
    tutorialCompleted: true,
    bestiary: {
      unlocked: true,
      discoveredIds: [],
      lastPage: 0,
      tutorialProgress: prog,
    },
  });
  assert.ok(sanitized);
  assert.deepEqual(sanitized.bestiary?.tutorialProgress?.completedDays, [1, 2, 3]);
  const firestorePayload = buildFirestoreSavePayload('uid_tutorial_3day_test', sanitized);
  assert.ok(Object.keys(firestorePayload.snapshot).length <= 40);

  // Instant Bestiary & Recipe Book prewarm/open & synchronous sprite render checks
  const viewmodelSrc = fs.readFileSync(
    fileURLToPath(new URL('./viewmodel.ts', import.meta.url)),
    'utf8'
  );
  assert.match(viewmodelSrc, /bookSpreadCanvasCache/);
  assert.match(viewmodelSrc, /snapOpenBookPose/);
  const engineSrc = fs.readFileSync(
    fileURLToPath(new URL('./engine.ts', import.meta.url)),
    'utf8'
  );
  assert.match(engineSrc, /prewarmBookCaches/);
  const recipeOverlaySrc = fs.readFileSync(
    fileURLToPath(new URL('../components/RecipeBookOverlay.tsx', import.meta.url)),
    'utf8'
  );
  assert.match(recipeOverlaySrc, /useLayoutEffect/);
});

test('town reputation crystals use volumetric 3D faceted rhombohedron geometry and strictly clipped screen polygons', async () => {
  const THREE = await import('three');
  const {
    buildCrystalScreenBoundsFromNdcCorners,
    createInnerRhombohedronCoreGeometry,
    createRhombohedronCrystalGeometry,
    CRYSTAL_OUTER_HALF_D,
    CRYSTAL_OUTER_HALF_H,
    CRYSTAL_OUTER_HALF_W,
  } = await import('./townCrystals');

  // 1. Volumetric 3D faceted rhombohedron solid (24 inclined triangular facets = 72 vertices)
  const outerGeo = createRhombohedronCrystalGeometry();
  const pos = outerGeo.getAttribute('position');
  const norm = outerGeo.getAttribute('normal');
  assert.equal(pos.count, 72);
  assert.ok(outerGeo.boundingBox);
  const size = new THREE.Vector3();
  outerGeo.boundingBox!.getSize(size);
  assert.ok(Math.abs(size.x - CRYSTAL_OUTER_HALF_W * 2) < 1e-4);
  assert.ok(Math.abs(size.y - CRYSTAL_OUTER_HALF_H * 2) < 1e-4);
  assert.ok(Math.abs(size.z - CRYSTAL_OUTER_HALF_D * 2) < 1e-4);
  assert.ok(size.z >= 0.2, 'crystal must be a true volumetric 3D solid, not a flat plane');

  // Verify multiple distinct inclined facet normals (not flat front/back planes only)
  const distinctNormals = new Set<string>();
  for (let i = 0; i < norm.count; i += 3) {
    distinctNormals.add(
      `${norm.getX(i).toFixed(2)},${norm.getY(i).toFixed(2)},${norm.getZ(i).toFixed(2)}`
    );
  }
  assert.ok(distinctNormals.size >= 12, `expected >= 12 distinct inclined facet normals, got ${distinctNormals.size}`);

  // 2. Inner glowing core fits strictly inside outer crystal shell
  const coreGeo = createInnerRhombohedronCoreGeometry();
  const coreSize = new THREE.Vector3();
  coreGeo.boundingBox!.getSize(coreSize);
  assert.ok(coreSize.x < size.x && coreSize.y < size.y && coreSize.z < size.z);
  outerGeo.dispose();
  coreGeo.dispose();

  // 3. Screen-space silhouette projection produces exact 4-corner clip polygon strictly within [0..100%]
  const bounds = buildCrystalScreenBoundsFromNdcCorners(
    'mirror_bridge',
    [
      new THREE.Vector3(0.0, 0.55, 0.2),   // top
      new THREE.Vector3(0.24, 0.0, 0.2),   // right
      new THREE.Vector3(0.0, -0.55, 0.2),  // bottom
      new THREE.Vector3(-0.24, 0.0, 0.2),  // left
    ],
    0.92
  );
  assert.ok(bounds);
  assert.equal(bounds.townId, 'mirror_bridge');
  assert.equal(bounds.clipPolygon.length, 4);
  assert.equal(bounds.clipPolygon[0].xPct, 50);
  assert.equal(bounds.clipPolygon[0].yPct, 0);
  assert.equal(bounds.clipPolygon[1].xPct, 100);
  assert.equal(bounds.clipPolygon[1].yPct, 50);
  assert.equal(bounds.clipPolygon[2].xPct, 50);
  assert.equal(bounds.clipPolygon[2].yPct, 100);
  assert.equal(bounds.clipPolygon[3].xPct, 0);
  assert.equal(bounds.clipPolygon[3].yPct, 50);
  assert.equal(bounds.opacity, 0.92);
});

test('crystals are [E]-only, water well has real open shaft depth, dismounted dragonfly rests grounded with still wings, and water bucket prompt is exact', () => {
  // 1. Reputation crystals cannot be triggered via left click / direct tap
  assert.equal(canDirectTapCabinProp('town_crystals'), false);
  const engineSrc = fs.readFileSync(
    fileURLToPath(new URL('./engine.ts', import.meta.url)),
    'utf8'
  );
  const overlaySrc = fs.readFileSync(
    fileURLToPath(new URL('../components/TownCrystalsOverlay.tsx', import.meta.url)),
    'utf8'
  );
  assert.equal(engineSrc.includes('isClientPointOnTownCrystals'), false);
  assert.equal(engineSrc.includes('[Clique / E] Erguer Cristais'), false);
  assert.ok(engineSrc.includes("'[E] Erguer Cristais de Reputação'"));
  assert.equal(overlaySrc.includes('[Clique / E / Esc]'), false);
  assert.ok(overlaySrc.includes('[E / Esc] Guardar os Cristais das Cidades'));

  // 2. Water well has real open center hole in terrain + hollow LatheGeometry curb + deep shaft & bucket travel
  const worldSrc = fs.readFileSync(
    fileURLToPath(new URL('./worldBuilder.ts', import.meta.url)),
    'utf8'
  );
  assert.ok(worldSrc.includes('cutoutHole: { x: WELL_POS.x, z: WELL_POS.z'));
  assert.ok(worldSrc.includes('wellCurbAndApron'));
  assert.ok(worldSrc.includes('wellShaftDeep'));
  assert.ok(worldSrc.includes('const bottomBucketY = -0.82;'));
  assert.equal(worldSrc.includes('const wellCurb = new THREE.Mesh('), false);

  // 3. Dismounted dragonfly rests on ground with completely still wings, planted legs, and no sinking
  for (let i = 0; i < 4; i++) {
    const wA = computeDragonflyWingPose(false, 0, 0.0, i);
    const wB = computeDragonflyWingPose(false, 0, 4.25, i);
    assert.equal(wA.amp, 0);
    assert.equal(wA.rotZ, wB.rotZ);
    assert.equal(wA.rotY, wB.rotY);
  }
  const restLegL = computeDragonflyLegPose(false, 0, 12.3, 4.0, 1, -1);
  const restLegR = computeDragonflyLegPose(false, 0, 12.3, 4.0, 1, 1);
  assert.equal(restLegL.hipRotX, 0);
  assert.equal(restLegR.hipRotX, 0);
  assert.equal(restLegL.hipRotZ, -restLegR.hipRotZ);
  assert.equal(restLegL.kneeRotX, -0.06);
  assert.equal(restLegR.kneeRotX, -0.06);

  // Verify parked ground Y keeps foot sole (~0.998m below group origin) safely on/above highest footprint surface
  const parkedY = computeDragonflyParkedGroundY([1.2, 1.38, 1.15, 1.42, 1.31]);
  assert.ok(parkedY - 1.42 >= 1.0, `Expected foot clearance >= 1.0m above max footprint, got ${parkedY - 1.42}`);
  assert.equal(parkedY, 1.42 + DRAGONFLY_GROUND_REST_HEIGHT);
  assert.equal(engineSrc.includes('Math.sin(this.elapsed * 2.4) * 0.14'), false);

  // 4. Water bucket interaction text is exact '[E] BALDE COM ÁGUA' without dragonfly suffix or Pegar verb
  assert.ok(engineSrc.includes("'[E] BALDE COM ÁGUA'"));
  assert.equal(engineSrc.includes('(para a libélula)'), false);
  assert.equal(engineSrc.includes('(for dragonfly)'), false);
});

test('collectible item aim prompts use [E] <ITEM> format without Pegar verb', () => {
  const cabinSrc = fs.readFileSync(
    fileURLToPath(new URL('./cabinDecorBuilder.ts', import.meta.url)),
    'utf8'
  );
  const worldSrc = fs.readFileSync(
    fileURLToPath(new URL('./worldBuilder.ts', import.meta.url)),
    'utf8'
  );
  const engineSrc = fs.readFileSync(
    fileURLToPath(new URL('./engine.ts', import.meta.url)),
    'utf8'
  );

  assert.ok(cabinSrc.includes("hint: '[E] CÂMERA POLAROID'"));
  assert.ok(cabinSrc.includes("hint: '[E] BESTIÁRIO'"));
  assert.ok(cabinSrc.includes("hint: '[E] LIVRO DE RECEITAS'"));
  assert.ok(worldSrc.includes("hint: '[E] FRASCO VAZIO'"));
  assert.ok(worldSrc.includes("hint: '[E] CAPA DE CHUVA AMARELA'"));
  assert.ok(worldSrc.includes("hint: '[E] REGADOR'"));
  assert.ok(worldSrc.includes("hint: '[E] GRAVETO'"));
  assert.ok(worldSrc.includes("hint: '[E] FRUTA SILVESTRE'"));
  assert.ok(worldSrc.includes("hint: '[E] ASA DE MORCEGO'"));
  assert.ok(worldSrc.includes("hint: '[E] CAIXA EMBALADA'"));
  assert.ok(engineSrc.includes("'[E] FILME POLAROID'"));
  assert.ok(engineSrc.includes("'[E] BALDE COM ÁGUA'"));

  assert.equal(/\[E\]\s*Pegar\b/i.test(cabinSrc), false);
  assert.equal(/\[E\]\s*Pegar\b/i.test(worldSrc), false);
  assert.equal(/\[E\]\s*Pegar\b/i.test(engineSrc), false);
});

test('looking directly at the dragonfly shows stacked [E] MONTAR / [F] AFAGAR prompt and separates [E] mount from [F] pet', () => {
  const normalCare = createInitialDragonflyCareState();
  const ptPrompt = getDragonflyInteractionPrompt(normalCare, 'pt-BR', false);
  assert.equal(ptPrompt.available, true);
  assert.equal(ptPrompt.hint, '[E] MONTAR\n[F] AFAGAR');
  assert.deepEqual(ptPrompt.hint.split('\n'), ['[E] MONTAR', '[F] AFAGAR']);

  const enPrompt = getDragonflyInteractionPrompt(normalCare, 'en', false);
  assert.equal(enPrompt.available, true);
  assert.equal(enPrompt.hint, '[E] MOUNT\n[F] PET');

  const thirstyPrompt = getDragonflyInteractionPrompt(
    { ...normalCare, dryDays: DRAGONFLY_DEHYDRATION_DAYS },
    'pt-BR',
    false
  );
  assert.equal(thirstyPrompt.hint, '[E] MONTAR\n[F] AFAGAR');

  const hudSrc = fs.readFileSync(
    fileURLToPath(new URL('../components/GameHud.tsx', import.meta.url)),
    'utf8'
  );
  assert.ok(hudSrc.includes(".split('\\n')"));

  const engineSrc = fs.readFileSync(
    fileURLToPath(new URL('./engine.ts', import.meta.url)),
    'utf8'
  );
  assert.ok(engineSrc.includes('getDragonflyInteractionPrompt(this.dragonflyCare, lang, touchMode)'));
  assert.ok(engineSrc.includes("const isInteractKey = matchesKeybind(code, this.keybinds, 'interact');"));
  assert.ok(engineSrc.includes("if (isInteractKey) this.triggerPrimaryAction();"));
  assert.ok(engineSrc.includes("if (code === 'KeyF') this.triggerSecondaryEmptyAction();"));
  assert.ok(
    engineSrc.indexOf("if (!this.body.isMounted && this.activeInteractable?.kind === 'dragonfly') {") <
      engineSrc.indexOf('if (this.isHoldingPolaroidFilm() && !this.activeShelfTarget) {')
  );
});

test('aim and interaction prompts show clean object/station names and direct actions without tutorial explanations', () => {
  for (const lang of ['pt-BR', 'en'] as const) {
    const cauldronPrompt = getLocalizedInteractablePrompt(
      {
        id: 'cauldron',
        kind: 'cauldron',
        label: 'CALDEIRÃO',
        hint: 'CALDEIRÃO',
        x: 0,
        y: 0,
        z: 0,
        radius: 2.4,
      },
      lang
    );
    assert.equal(cauldronPrompt.hint, lang === 'en' ? 'CAULDRON' : 'CALDEIRÃO');
    assert.equal(cauldronPrompt.label, lang === 'en' ? 'CAULDRON' : 'CALDEIRÃO');

    const benchPrompt = getLocalizedInteractablePrompt(
      {
        id: 'packing_station',
        kind: 'packing_station',
        label: 'MESA DE EMBALAGEM',
        hint: 'MESA DE EMBALAGEM',
        x: 0,
        y: 0,
        z: 0,
        radius: 2.4,
      },
      lang
    );
    assert.equal(benchPrompt.hint, lang === 'en' ? 'PACKING BENCH' : 'MESA DE EMBALAGEM');
    assert.equal(benchPrompt.label, lang === 'en' ? 'PACKING BENCH' : 'MESA DE EMBALAGEM');

    const emptyBoardDay = getOrderBoardEmptyPrompt(false, true, lang);
    assert.ok(!/aguarde o anoitecer|volte ao anoitecer|awaits dusk|return at dusk/i.test(emptyBoardDay.hint));

    const emptyBoardNight = getOrderBoardEmptyPrompt(true, false, lang);
    assert.ok(!/descanse na cama|rest in bed/i.test(emptyBoardNight.hint));

    const emptyBucketDf = getDragonflyInteractionPrompt(
      { dryDays: 0, wellBucketState: 'in_hand_empty' },
      lang,
      false
    );
    assert.ok(!/devolva ao poço|return to well/i.test(emptyBucketDf.hint));
  }

  const engineSrc = fs.readFileSync(
    fileURLToPath(new URL('./engine.ts', import.meta.url)),
    'utf8'
  );
  const gazeStart = engineSrc.indexOf('private updateGazeInteractables()');
  const gazeEnd = engineSrc.indexOf('private getSignpostHintForCurrentViewer(');
  assert.ok(gazeStart >= 0 && gazeEnd > gazeStart);
  const gazeSrc = engineSrc.slice(gazeStart, gazeEnd);
  const worldSrc = fs.readFileSync(
    fileURLToPath(new URL('./worldBuilder.ts', import.meta.url)),
    'utf8'
  );
  const i18nSrc = fs.readFileSync(
    fileURLToPath(new URL('./i18n.ts', import.meta.url)),
    'utf8'
  );

  const forbiddenPromptPhrases = [
    'Segure uma poção [1]',
    'Hold a potion [1]',
    'Equipe um ingrediente na Mochila [1]',
    'Equip an ingredient in Backpack [1]',
    'Equipe um ingrediente [1]',
    'Pegue o Regador na porta',
    'Grab Watering Can at door',
    'Encha no balde do poço',
    'Refill at well bucket',
    'Colete flores ou ervas na floresta',
    'Gather wild flowers or herbs in the woods',
    'Colete gravetos na floresta',
    'Gather sticks in the forest',
    'Guarde no Armazém de Madeira',
    'Store in Wood Shed',
    'Alimente com gravetos para aquecer',
    'Feed sticks to heat the cauldron',
    'Leve ao Caldeirão',
    'Take it to the Cauldron',
    'compre óleo nas cidades',
    'buy oil at village shops',
    'Aceite um contrato no Mural para lacrar',
    'Accept an order on Board to seal',
    'fotografe com [X]',
    'snap with [X]',
    'Aponte para uma folha pregada',
    'Aim at a pinned parchment',
  ];

  for (const phrase of forbiddenPromptPhrases) {
    assert.equal(gazeSrc.includes(phrase), false, `updateGazeInteractables must not contain prompt phrase: ${phrase}`);
    assert.equal(worldSrc.includes(phrase), false, `worldBuilder.ts must not contain prompt phrase: ${phrase}`);
    assert.equal(i18nSrc.includes(phrase), false, `i18n.ts must not contain prompt phrase: ${phrase}`);
  }
});

test('well and handheld buckets are open-top hollow vessels without lids, sync water surface, and suppress bucket action toasts', () => {
  const worldSrc = fs.readFileSync(
    fileURLToPath(new URL('./worldBuilder.ts', import.meta.url)),
    'utf8'
  );
  const viewmodelSrc = fs.readFileSync(
    fileURLToPath(new URL('./viewmodel.ts', import.meta.url)),
    'utf8'
  );
  const engineSrc = fs.readFileSync(
    fileURLToPath(new URL('./engine.ts', import.meta.url)),
    'utf8'
  );

  // 1. Open-top hollow LatheGeometry + open-ended hoops (no lid/cap) in both world well & handheld viewmodel
  assert.ok(worldSrc.includes('new THREE.LatheGeometry(wbProfilePoints, 8)'));
  assert.ok(worldSrc.includes('new THREE.CylinderGeometry(0.212, 0.207, 0.036, 8, 1, true)'));
  assert.ok(worldSrc.includes('new THREE.CylinderGeometry(0.182, 0.176, 0.036, 8, 1, true)'));
  assert.ok(worldSrc.includes('wellBucketWaterMesh.visible ='));

  assert.ok(viewmodelSrc.includes('new THREE.LatheGeometry(bucketProfilePoints, 8)'));
  assert.equal(viewmodelSrc.includes('bucketRim'), false);
  assert.ok(viewmodelSrc.includes('new THREE.CylinderGeometry(0.093, 0.0905, 0.018, 8, 1, true)'));
  assert.ok(viewmodelSrc.includes('new THREE.CylinderGeometry(0.08, 0.077, 0.018, 8, 1, true)'));
  assert.ok(viewmodelSrc.includes('bucketWaterSurface.visible = waterBucketHasWater;'));

  // 2. Bucket/well success paths never emit action-confirmation toasts while requested warnings stay intact
  const wellStart = engineSrc.indexOf("case 'water_well':");
  const wellEnd = engineSrc.indexOf("case 'bat':");
  assert.ok(wellStart >= 0 && wellEnd > wellStart);
  const wellSrc = engineSrc.slice(wellStart, wellEnd);
  assert.equal(wellSrc.includes('lowerWellBucket(this.dragonflyCare'), true);
  assert.equal(wellSrc.includes('takeFilledWellBucket(this.dragonflyCare'), true);
  assert.equal(wellSrc.includes('returnBucketToWell(this.dragonflyCare'), true);

  // Check none of the bucket success branches call showToast(res.message)
  const takeIdx = wellSrc.indexOf('takeFilledWellBucket(this.dragonflyCare');
  const returnIdx = wellSrc.indexOf('returnBucketToWell(this.dragonflyCare');
  assert.equal(wellSrc.slice(takeIdx, returnIdx).includes('this.showToast(res.message)'), false);
  assert.equal(wellSrc.slice(returnIdx).includes('this.showToast(res.message)'), false);

  // Specific requested warnings remain intact
  assert.ok(engineSrc.includes('this.showToast(raincoatCheck.message)'));
  assert.ok(engineSrc.includes('O animal se assustou! Agache usando [Ctrl]'));
  assert.ok(engineSrc.includes('O morcego se assustou! Agache com [Ctrl]'));
});

test('night-arrival top-of-screen banners are removed and resting on bed immediately advances wait_dusk tutorial steps', () => {
  const engineSrc = fs.readFileSync(
    fileURLToPath(new URL('./engine.ts', import.meta.url)),
    'utf8'
  );

  // 1. Night/dusk/late-night arrival banners are no longer shown at top of screen
  const forbiddenNightToasts = [
    'Anoitecer chegou!',
    'Dusk has arrived!',
    'Noite densa na floresta.',
    'Deep night falls over the woods.',
    'Madrugada: volte à cabana',
    'Late night: return to the cabin',
  ];
  for (const phrase of forbiddenNightToasts) {
    assert.equal(engineSrc.includes(phrase), false, `engine.ts must not emit night-arrival toast: ${phrase}`);
  }

  // Specific requested warnings still remain intact
  assert.ok(engineSrc.includes('this.showToast(raincoatCheck.message)'));
  assert.ok(engineSrc.includes('this.animalStealthHintText'));

  // 2. Bed transition block updates HUD immediately with force=true
  const bedIdx = engineSrc.indexOf('const transition = computeBedTransition(this.hourFloat);');
  assert.ok(bedIdx >= 0);
  const bedSlice = engineSrc.slice(bedIdx, bedIdx + 3500);
  assert.ok(bedSlice.includes('this.emitHud(true);'));

  // 3. Resting on bed (computeBedTransition -> REST_TO_DUSK_HOUR = 17.75) immediately advances wait_dusk across all 7 days
  const bedRest = computeBedTransition(16.0);
  assert.equal(bedRest.kind, 'to_night');
  assert.equal(bedRest.nextHourFloat, REST_TO_DUSK_HOUR);
  assert.equal(isNightPeriod(bedRest.nextHourFloat), true);

  const dayOrders = {
    1: createOrdersForDay(1, 1),
    2: createOrdersForDay(2, 4),
    3: createOrdersForDay(3, 8),
  } as const;

  const baseInput = (day: 1 | 2 | 3, hourFloat: number): DailyTutorialEvalInput => ({
    day,
    hourFloat,
    tutorialCompleted: day > 1,
    tutorialProgress: {
      completedDays: Array.from({ length: day - 1 }, (_, i) => i + 1),
      flags: {
        ...createInitialTutorialProgress().flags,
        tendedHearthOrWood: true,
        plantedOrWateredBed: true,
        usedWellOrHydrated: true,
        usedPolaroidCamera: true,
        inspectedTownCrystals: true,
      },
      lastRewardDay: day > 1 ? day - 1 : null,
    },
    hasPolaroidCamera: true,
    hasBestiaryKit: true,
    hasRecipeBook: true,
    hasWateringCan: true,
    hasRaincoat: true,
    wearingRaincoat: true,
    cabinHearthLit: true,
    sticksCarried: 0,
    shedSticks: 0,
    ingredients: { ...createEmptyIngredients(), flor_orvalho: 2, cogumelo_vidro: 2 },
    craftedPotions: createEmptyPotions(),
    shelfPotions: createEmptyPotions(),
    packedBoxes: createEmptyPackedBoxes(),
    gardenBeds: createInitialGardenBeds(),
    cauldronIngredients: [],
    packingBenchPotionId: null,
    activeContractOrderId: null,
    deliveries: dayOrders[day].map((o) => ({ ...o })),
    equippedIngredientId: null,
    equippedPotionId: null,
    holdingEmptyFlask: false,
    isCarryingBox: false,
    isMounted: false,
    dragonflyHydratedToday: true,
    polaroidShotsCount: 1,
    playerX: 0,
    playerZ: 0,
  });

  const expectedByDay: Record<1 | 2 | 3, [string, string]> = {
    1: ['d1_wait_dusk', 'd1_order_board'],
    2: ['d2_wait_dusk', 'd2_accept_urgent'],
    3: ['d3_wait_dusk', 'd3_accept_order'],
  };

  for (const day of [1, 2, 3] as const) {
    const [beforeId, afterId] = expectedByDay[day];
    assert.equal(evaluateDailyTutorialState(baseInput(day, 16.0), 'pt-BR')?.stepId, beforeId);
    assert.equal(evaluateDailyTutorialState(baseInput(day, bedRest.nextHourFloat), 'pt-BR')?.stepId, afterId);
    assert.equal(evaluateDailyTutorialState(baseInput(day, 1.0), 'en')?.stepId, afterId);
  }
});

test('Tutorial Day 1 step 3 uses armazém de madeira instead of barracão', () => {
  const step = evaluateDailyTutorialState(
    {
      day: 1,
      hourFloat: 12.0,
      tutorialCompleted: false,
      tutorialProgress: createInitialTutorialProgress(),
      hasPolaroidCamera: true,
      hasBestiaryKit: true,
      hasRecipeBook: true,
      hasWateringCan: false,
      hasRaincoat: false,
      wearingRaincoat: false,
      cabinHearthLit: false,
      sticksCarried: 0,
      shedSticks: 0,
      ingredients: { ...createEmptyIngredients(), flor_orvalho: 1, cogumelo_vidro: 1 },
      craftedPotions: createEmptyPotions(),
      shelfPotions: createEmptyPotions(),
      packedBoxes: createEmptyPackedBoxes(),
      gardenBeds: createInitialGardenBeds(),
      cauldronIngredients: [],
      packingBenchPotionId: null,
      activeContractOrderId: null,
      deliveries: createOrdersForDay(1, 1),
      equippedIngredientId: null,
      equippedPotionId: null,
      holdingEmptyFlask: false,
      isCarryingBox: false,
      isMounted: false,
      dragonflyHydratedToday: false,
      polaroidShotsCount: 0,
      playerX: 0,
      playerZ: 0,
    },
    'pt-BR'
  );
  assert.ok(step);
  assert.equal(step.stepId, 'd1_hearth');
  assert.match(step.body, /armazém de madeira/);
  assert.doesNotMatch(step.body, /barracão/i);

  const tutorialSrc = fs.readFileSync(
    fileURLToPath(new URL('./tutorialSystem.ts', import.meta.url)),
    'utf8'
  );
  assert.doesNotMatch(tutorialSrc, /barracão/i);
});

test('Desk pickup animation keeps books on desk-to-bag glide while Polaroid camera uses dedicated neck-strap animation', () => {
  // 1. Duration is fast (0.3s - 0.4s) for desk books
  assert.ok(DESK_PICKUP_ANIM_DURATION >= 0.3 && DESK_PICKUP_ANIM_DURATION <= 0.4);

  // 2. Motion curve lifts item upward off desk, turns smoothly toward player, glides down, and scales down slightly
  const start = evaluateDeskPickupMotion(0);
  const early = evaluateDeskPickupMotion(0.22);
  const mid = evaluateDeskPickupMotion(0.55);
  const end = evaluateDeskPickupMotion(1);

  assert.equal(start.upLiftMeters, 0);
  assert.equal(start.glideT, 0);
  assert.equal(start.turnT, 0);
  assert.equal(start.scale, 1);

  assert.ok(early.upLiftMeters > 0.08);
  assert.ok(early.turnT > 0 && early.turnT < 1);
  assert.ok(mid.glideT > early.glideT && mid.glideT < 1);
  assert.ok(mid.turnT > early.turnT);

  assert.equal(end.upLiftMeters, 0);
  assert.equal(end.glideT, 1);
  assert.equal(end.turnT, 1);
  assert.ok(end.scale < 0.7 && end.scale > 0.45);

  // 3. Camera micro-tilt/sway for desk books AND Polaroid neck-strap animation are subtle mid-animation and strictly 0 at boundaries
  const swayStart = evaluateDeskPickupCameraSway(0);
  const swayMid = evaluateDeskPickupCameraSway(0.45);
  const swayEnd = evaluateDeskPickupCameraSway(1);
  assert.deepEqual(swayStart, { pitchOffset: 0, rollOffset: 0, yawOffset: 0 });
  assert.deepEqual(swayEnd, { pitchOffset: 0, rollOffset: 0, yawOffset: 0 });
  assert.ok(Math.abs(swayMid.pitchOffset) > 0 && Math.abs(swayMid.pitchOffset) < 0.05);
  assert.ok(Math.abs(swayMid.rollOffset) > 0 && Math.abs(swayMid.rollOffset) < 0.05);
  assert.ok(Math.abs(swayMid.yawOffset) > 0 && Math.abs(swayMid.yawOffset) < 0.05);

  const strapSwayStart = evaluateStudyPickupCameraSway(0);
  const strapSwayOverhead = evaluateStudyPickupCameraSway(0.48);
  const strapSwaySettle = evaluateStudyPickupCameraSway(0.8);
  const strapSwayEnd = evaluateStudyPickupCameraSway(1);
  assert.deepEqual(strapSwayStart, { pitchOffset: 0, rollOffset: 0, yawOffset: 0 });
  assert.deepEqual(strapSwayEnd, { pitchOffset: 0, rollOffset: 0, yawOffset: 0 });
  assert.ok(strapSwayOverhead.pitchOffset > 0 && strapSwayOverhead.pitchOffset < 0.05);
  assert.ok(strapSwaySettle.pitchOffset < 0 && Math.abs(strapSwaySettle.pitchOffset) < 0.05);
  assert.ok(Math.abs(strapSwayOverhead.rollOffset) > 0 && Math.abs(strapSwayOverhead.rollOffset) < 0.05);
  assert.ok(Math.abs(strapSwayOverhead.yawOffset) > 0 && Math.abs(strapSwayOverhead.yawOffset) < 0.05);

  // 4. Engine wiring: Polaroid camera triggers dedicated neck-strap pickup + cloth/strap SFX + sway,
  //    while Bestiary and Recipe Book keep the desk-to-bag pickup animation isolated
  const engineSrc = fs.readFileSync(
    fileURLToPath(new URL('./engine.ts', import.meta.url)),
    'utf8'
  );
  const camIdx = engineSrc.indexOf('private collectPolaroidCamera()');
  const camSlice = engineSrc.slice(camIdx, camIdx + 550);
  assert.ok(camSlice.includes("this.viewmodel.setStudyPickupMode('camera_only')"));
  assert.ok(camSlice.includes('this.studyPickupAnimTimer = STUDY_PICKUP_ANIM_DURATION'));
  assert.ok(camSlice.includes('this.audio.playStudyPickupClothAndStrap()'));
  assert.ok(!camSlice.includes("this.world.triggerDeskItemPickup('polaroid_camera')"));
  assert.ok(!camSlice.includes('this.deskPickupCamTimer ='));

  const bestIdx = engineSrc.indexOf('private collectBestiaryBook()');
  const bestSlice = engineSrc.slice(bestIdx, bestIdx + 450);
  assert.ok(bestSlice.includes("this.world.triggerDeskItemPickup('bestiary')"));
  assert.ok(bestSlice.includes('this.deskPickupCamTimer = DESK_PICKUP_ANIM_DURATION'));
  assert.ok(bestSlice.includes('this.audio.playDeskBookPickup()'));
  assert.ok(!bestSlice.includes('this.studyPickupAnimTimer ='));

  const recIdx = engineSrc.indexOf('private collectRecipeBook()');
  const recSlice = engineSrc.slice(recIdx, recIdx + 450);
  assert.ok(recSlice.includes("this.world.triggerDeskItemPickup('recipe_book')"));
  assert.ok(recSlice.includes('this.deskPickupCamTimer = DESK_PICKUP_ANIM_DURATION'));
  assert.ok(recSlice.includes('this.audio.playDeskBookPickup()'));
  assert.ok(!recSlice.includes('this.studyPickupAnimTimer ='));

  assert.ok(engineSrc.includes('this.world.updateDeskItemPickups(dt, this.camera)'));
  assert.ok(engineSrc.includes('evaluateStudyPickupCameraSway'));

  // 5. Audio pickup SFX safely no-op when uninitialized
  const audio = new GameAudio();
  audio.playStudyPickupClothAndStrap();
  audio.playDeskBookPickup();
});

test('Day-complete Deliveries counter reflects real replenished deliveries as an absolute count without /3 denominator', async () => {
  const { getDeliveredTodayCount } = await import('./tutorialSystem');
  const { createOrderHistoryEntry } = await import('./townReputation');

  const day1Orders = createOrdersForDay(1, 1);
  // Even after replenishDeliveredOrderSlot replaces deliveries with undelivered slots,
  // getDeliveredTodayCount accurately counts 4 deliveries via orderHistory / dayDeliveriesCount
  const history4 = [0, 1, 2, 3].map((idx) =>
    createOrderHistoryEntry(day1Orders[idx % day1Orders.length], 30, 1, `20:0${idx}`)
  );
  assert.equal(
    getDeliveredTodayCount({
      day: 1,
      deliveries: createOrdersForDay(1, 5),
      orderHistory: history4,
    }),
    4
  );
  assert.equal(
    getDeliveredTodayCount({
      day: 2,
      deliveries: createOrdersForDay(2, 10),
      deliveredTodayCount: 5,
      orderHistory: history4,
    }),
    5
  );

  const modalsSrc = fs.readFileSync(
    fileURLToPath(new URL('../components/GameModals.tsx', import.meta.url)),
    'utf8'
  );
  assert.ok(modalsSrc.includes('getDeliveredTodayCount('));
  assert.ok(modalsSrc.includes('{deliveredCount}'));
  assert.equal(modalsSrc.includes('{deliveredCount}/{hud.deliveries.length}'), false);

  const engineSrc = fs.readFileSync(
    fileURLToPath(new URL('./engine.ts', import.meta.url)),
    'utf8'
  );
  assert.ok(engineSrc.includes('this.dayDeliveriesCount += 1;'));
  assert.ok(engineSrc.includes('dayDeliveriesCount: this.dayDeliveriesCount'));
});

test('Direct house door/plaque delivery, urgent-only top-left HUD countdown, Day 2 Step 12 shop fix, and organic dragonfly wing audio', async () => {
  const { formatUrgentCountdownClock } = await import('./townReputation');

  assert.equal(formatUrgentCountdownClock(3.0, 'pt-BR'), '03:00');
  assert.equal(formatUrgentCountdownClock(1.25, 'pt-BR'), '01:15');
  assert.equal(formatUrgentCountdownClock(0, 'pt-BR'), 'Expirado');
  assert.equal(formatUrgentCountdownClock(0, 'en'), 'Expired');

  const townBuilderSrc = fs.readFileSync(
    fileURLToPath(new URL('./townBuilder.ts', import.meta.url)),
    'utf8'
  );
  assert.ok(townBuilderSrc.includes('doorHitProxy'));
  assert.ok(townBuilderSrc.includes('plaqueProxy'));
  assert.ok(townBuilderSrc.includes('villagerHitProxy'));
  assert.ok(townBuilderSrc.includes('counterGroup.position.set(counterX, 0, counterZ)'));

  const engineSrc = fs.readFileSync(
    fileURLToPath(new URL('./engine.ts', import.meta.url)),
    'utf8'
  );
  assert.ok(engineSrc.includes('const hasMatchingBox = this.carriedParcels.some((p) => p.orderId === order.id);'));
  assert.ok(engineSrc.includes('isDay2LanternTutorialStepActive'));
  assert.ok(engineSrc.includes("dialogue.shopId === 'lantern_atelier'"));

  const hudSrc = fs.readFileSync(
    fileURLToPath(new URL('../components/GameHud.tsx', import.meta.url)),
    'utf8'
  );
  assert.equal(hudSrc.includes('formatDayDeliveriesHudLine'), false);
  assert.equal(hudSrc.includes('shouldShowContractHudBlock'), false);
  assert.ok(hudSrc.includes('urgentContracts.length > 0'));
  assert.ok(hudSrc.includes('formatUrgentCountdownClock('));

  const audioSrc = fs.readFileSync(
    fileURLToPath(new URL('./audio.ts', import.meta.url)),
    'utf8'
  );
  const wingBeatIdx = audioSrc.indexOf('private playDragonflyWingBeatAt(');
  const wingBeatSlice = audioSrc.slice(wingBeatIdx, wingBeatIdx + 2400);
  assert.equal(wingBeatSlice.includes("type = 'square'"), false);
  assert.ok(wingBeatSlice.includes("bp.type = 'bandpass'"));
  assert.ok(wingBeatSlice.includes("thrumOsc.type = 'sine'"));
});

test('Order scrolls omit selo noturno cleanly and Day 3 step 8 tutorial copy stops at first period', async () => {
  const { evaluateDailyTutorialState } = await import('./tutorialSystem');
  const { createInitialTutorialProgress } = await import('./tutorialSystem');

  const boardSrc = fs.readFileSync(
    fileURLToPath(new URL('../components/CabinStationModal.tsx', import.meta.url)),
    'utf8'
  );
  const listSrc = fs.readFileSync(
    fileURLToPath(new URL('../components/RetroOverlayModal.tsx', import.meta.url)),
    'utf8'
  );
  const stampSrc = fs.readFileSync(
    fileURLToPath(new URL('../components/OrderStampCutscene.tsx', import.meta.url)),
    'utf8'
  );
  const dlgSrc = fs.readFileSync(
    fileURLToPath(new URL('../components/TownDialogueModal.tsx', import.meta.url)),
    'utf8'
  );

  assert.ok(boardSrc.includes("displayOrder.tag === 'entrega urgente'"));
  assert.ok(listSrc.includes("inspectedOrder.tag === 'entrega urgente'"));
  assert.ok(stampSrc.includes("ord.tag === 'entrega urgente'"));
  assert.ok(dlgSrc.includes("order.tag === 'entrega urgente'"));

  const day3Orders = createOrdersForDay(3, 1);
  const targetOrder =
    day3Orders.find((o) => o.townId === 'mushroom_skylight') ?? day3Orders[0];
  const tutProg = {
    ...createInitialTutorialProgress(),
    completedDays: [1, 2],
    flags: {
      ...createInitialTutorialProgress().flags,
      day3SawBoard: true,
      boardAccepted: true,
      packedBox: true,
    },
  };
  const d3Input = {
    day: 3,
    hourFloat: 19.2,
    tutorialCompleted: false,
    tutorialProgress: tutProg,
    hasPolaroidCamera: true,
    hasBestiaryKit: true,
    hasRecipeBook: true,
    hasWateringCan: true,
    hasRaincoat: true,
    wearingRaincoat: true,
    cabinHearthLit: true,
    sticksCarried: 0,
    shedSticks: 2,
    ingredients: createEmptyIngredients(),
    craftedPotions: createEmptyPotions(),
    shelfPotions: createEmptyPotions(),
    packedBoxes: { ...createEmptyPackedBoxes(), [targetOrder.townId]: 1 },
    gardenBeds: [],
    cauldronIngredients: [],
    packingBenchPotionId: null,
    activeContractOrderId: targetOrder.id,
    deliveries: day3Orders,
    equippedIngredientId: null,
    equippedPotionId: null,
    holdingEmptyFlask: false,
    isCarryingBox: true,
    isMounted: true,
    dragonflyHydratedToday: true,
    wateringCanWater: 3,
    seeds: createEmptyIngredients(),
    polaroidShotsCount: 2,
    playerX: 0,
    playerZ: 0,
    deliveredTodayCount: 0,
    orderHistory: [],
    lanternLevel: 1,
    barkCoins: 80,
    isCrouching: false,
  };

  const viewPt = evaluateDailyTutorialState(d3Input, 'pt-BR');
  assert.ok(viewPt);
  assert.equal(viewPt.stepId, 'd3_deliver_order');
  assert.equal(viewPt.body.includes('Agache'), false);
  assert.ok(viewPt.body.endsWith('entregue a caixa [4].'));

  const viewEn = evaluateDailyTutorialState(d3Input, 'en');
  assert.ok(viewEn);
  assert.equal(viewEn.stepId, 'd3_deliver_order');
  assert.equal(viewEn.body.includes('Crouch'), false);
  assert.ok(viewEn.body.endsWith('deliver box [4].'));
});

test('mushroom coat supports equip/hang, automatic rack swap with raincoat, thermal cold protection, backpack entry, prompt, and <= 40-key save', () => {
  // 1. Day-1 Raincoat pickup stays unchanged when Mushroom Coat is not owned
  const rainOnlyPickup = interactCoatRackGarment(
    {
      hasRaincoat: false,
      wearingRaincoat: false,
      hasMushroomCoat: false,
      wearingMushroomCoat: false,
    },
    'raincoat',
    'pt-BR'
  );
  assert.equal(rainOnlyPickup.action, 'picked_up');
  assert.equal(rainOnlyPickup.hasRaincoat, true);
  assert.equal(rainOnlyPickup.wearingRaincoat, false);
  assert.equal(rainOnlyPickup.rackHasRaincoat, false);
  assert.equal(rainOnlyPickup.rackHasMushroomCoat, true);

  // 2. Equipping Mushroom Coat while carrying/wearing Raincoat automatically returns Raincoat to its hook
  const swapToMushroom = interactCoatRackGarment(
    {
      hasRaincoat: true,
      wearingRaincoat: true,
      hasMushroomCoat: false,
      wearingMushroomCoat: false,
    },
    'mushroom_coat',
    'pt-BR'
  );
  assert.equal(swapToMushroom.action, 'swapped');
  assert.equal(swapToMushroom.swappedOut, 'raincoat');
  assert.equal(swapToMushroom.hasRaincoat, false);
  assert.equal(swapToMushroom.wearingRaincoat, false);
  assert.equal(swapToMushroom.rackHasRaincoat, true);
  assert.equal(swapToMushroom.hasMushroomCoat, true);
  assert.equal(swapToMushroom.wearingMushroomCoat, true);
  assert.equal(swapToMushroom.rackHasMushroomCoat, false);

  // 3. Equipping Raincoat from rack while holding Mushroom Coat automatically returns Mushroom Coat to its hook
  const swapToRaincoat = interactCoatRackGarment(
    {
      hasRaincoat: false,
      wearingRaincoat: false,
      hasMushroomCoat: true,
      wearingMushroomCoat: true,
    },
    'raincoat',
    'en'
  );
  assert.equal(swapToRaincoat.action, 'swapped');
  assert.equal(swapToRaincoat.swappedOut, 'mushroom_coat');
  assert.equal(swapToRaincoat.hasRaincoat, true);
  assert.equal(swapToRaincoat.wearingRaincoat, true);
  assert.equal(swapToRaincoat.rackHasRaincoat, false);
  assert.equal(swapToRaincoat.hasMushroomCoat, false);
  assert.equal(swapToRaincoat.wearingMushroomCoat, false);
  assert.equal(swapToRaincoat.rackHasMushroomCoat, true);

  // 4. Hanging Mushroom Coat back on its own hook clears inventory and shows it on rack again
  const hangBackMush = interactCoatRackGarment(
    {
      hasRaincoat: false,
      wearingRaincoat: false,
      hasMushroomCoat: true,
      wearingMushroomCoat: true,
    },
    'mushroom_coat',
    'pt-BR'
  );
  assert.equal(hangBackMush.action, 'hung_up');
  assert.equal(hangBackMush.hasMushroomCoat, false);
  assert.equal(hangBackMush.wearingMushroomCoat, false);
  assert.equal(hangBackMush.rackHasMushroomCoat, true);

  // 5. Thermal cold protection blocks chill both outdoors in heavy rain AND in unheated cabin, while decaying existing chill
  const mushroomWarmthState = createInitialColdExposureState();
  mushroomWarmthState.exposure = 40;
  for (let i = 0; i < 120; i++) {
    stepRainColdExposure(
      mushroomWarmthState,
      {
        rainIntensity: 1.0,
        isInsideCabin: false,
        wearingRaincoat: false,
        wearingMushroomCoat: true,
        cabinHearthLit: false,
        isNight: true,
      },
      0.5
    );
  }
  assert.equal(mushroomWarmthState.pendingCold, false);
  assert.equal(mushroomWarmthState.exposure, 0);

  const cabinNoHearth = createInitialColdExposureState();
  cabinNoHearth.exposure = 22;
  for (let i = 0; i < 60; i++) {
    stepRainColdExposure(
      cabinNoHearth,
      {
        rainIntensity: 0,
        isInsideCabin: true,
        wearingRaincoat: false,
        wearingMushroomCoat: true,
        cabinHearthLit: false,
        isNight: true,
      },
      0.5
    );
  }
  assert.equal(cabinNoHearth.pendingCold, false);
  assert.equal(cabinNoHearth.exposure, 0);

  // 6. Localized prompt uses minimalist object name and clean backpack entry
  const mushInteractable = {
    id: 'mushroom_coat_rack',
    kind: 'mushroom_coat_rack' as const,
    label: 'Casaco de Cogumelos',
    hint: '[E] CASACO DE COGUMELOS',
    x: 0,
    y: 1.5,
    z: 0,
    radius: 1.4,
  };
  const promptPt = getLocalizedInteractablePrompt(mushInteractable, 'pt-BR');
  assert.equal(promptPt.hint, '[E] CASACO DE COGUMELOS');
  const promptEn = getLocalizedInteractablePrompt(mushInteractable, 'en');
  assert.equal(promptEn.hint, '[E] MUSHROOM COAT');

  const storedBag = buildBackpackInventoryEntries(
    {
      craftedPotions: createEmptyPotions(),
      healingPotions: 0,
      emptyFlasks: 0,
      ingredients: createEmptyIngredients(),
      hasWateringCan: false,
      hasBestiaryKit: false,
      hasMushroomCoat: true,
      wearingMushroomCoat: false,
    },
    'pt-BR'
  );
  assert.ok(storedBag.some((e) => e.kind === 'mushroom_coat' && e.name === 'Casaco de Cogumelos (Vestir)'));

  const wornBag = buildBackpackInventoryEntries(
    {
      craftedPotions: createEmptyPotions(),
      healingPotions: 0,
      emptyFlasks: 0,
      ingredients: createEmptyIngredients(),
      hasWateringCan: false,
      hasBestiaryKit: false,
      hasMushroomCoat: true,
      wearingMushroomCoat: true,
    },
    'pt-BR'
  );
  assert.equal(wornBag.some((e) => e.kind === 'mushroom_coat'), false);

  // 7. Persistence helper + saveData sanitization preserve <= 40 top-level keys & mutual coat exclusion
  const store = new Map<string, string>();
  const mockStorage: StorageLike = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => {
      store.set(k, v);
    },
  };
  savePersistedMushroomCoatState(true, true, mockStorage);
  assert.deepEqual(loadPersistedMushroomCoatState(mockStorage), {
    hasMushroomCoat: true,
    wearingMushroomCoat: true,
  });
  savePersistedMushroomCoatState(false, true, mockStorage);
  assert.deepEqual(loadPersistedMushroomCoatState(mockStorage), {
    hasMushroomCoat: false,
    wearingMushroomCoat: false,
  });

  const savedConflict = sanitizeSerializableProgress({
    day: 2,
    hourFloat: START_HOUR,
    score: 100,
    bestScore: 100,
    barkCoins: 40,
    upgrades: createInitialUpgrades(),
    consumables: createInitialConsumables(),
    oilFlasks: 2,
    potionsCarried: 1,
    hasWateringCan: true,
    hasRaincoat: true,
    wearingRaincoat: true,
    coldState: createInitialColdExposureState(),
    sneezeCooldown: 0,
    emptyFlasks: 0,
    completedDeliveriesCount: 1,
    tutorialCompleted: false,
    tutorialReturnedToCabin: false,
    activeContractOrderId: null,
    deliveries: createOrdersForDay(2, 2),
    ingredients: createEmptyIngredients(),
    seeds: createEmptySeeds(),
    craftedPotions: createEmptyPotions(),
    shelfSlots: createEmptyShelfSlots(),
    packedBoxes: createEmptyPackedBoxes(),
    gardenBeds: createInitialGardenBeds(),
    cauldronIngredients: [],
    discoveredIngredients: [],
    discoveredRecipes: [],
    packingBenchPotionId: null,
    cabinOilCharges: MAX_CABIN_OIL_CHARGES,
    carryingPurchasedOilBarrel: false,
    settings: {
      headBobEnabled: true,
      ps1JitterEnabled: true,
      bottomHudHintsEnabled: true,
      muted: false,
      ...DEFAULT_AUDIO_VOLUME_SETTINGS,
      difficulty: 'normal',
      inputModePreference: 'auto',
      language: 'pt-BR',
    },
    bestiary: {
      unlocked: true,
      discoveredIds: [],
      lastPage: 0,
      hasMushroomCoat: true,
      wearingMushroomCoat: true,
    },
  });
  assert.ok(savedConflict !== null);
  assert.ok(Object.keys(savedConflict).length <= 40);
  assert.equal(savedConflict.bestiary?.hasMushroomCoat, true);
  assert.equal(savedConflict.bestiary?.wearingMushroomCoat, false);
});

test('top-left HUD follows Day/Time -> Weather/Temp -> Urgent Timer hierarchy and tutorial uses dark frosted glass', () => {
  // 1. Warm afternoon outdoors -> Limpo / Clear around 21°C
  const warmDayPt = computeHudWeatherTemperature(
    {
      hourFloat: 13.5,
      weatherState: 'clear',
      rainIntensity: 0,
      inCrossroadsFog: false,
      inCabin: false,
      cabinHearthLit: true,
      nearCampfire: false,
      coldImmunityTimer: 0,
      wearingMushroomCoat: false,
      wearingRaincoat: false,
    },
    'pt-BR'
  );
  assert.equal(warmDayPt.weatherLabel, 'Limpo');
  assert.equal(warmDayPt.tone, 'clear');
  assert.ok(warmDayPt.temperatureC >= 19 && warmDayPt.temperatureC <= 23);

  const warmDayEn = computeHudWeatherTemperature(
    {
      hourFloat: 13.5,
      weatherState: 'clear',
      rainIntensity: 0,
      inCrossroadsFog: false,
      inCabin: false,
      cabinHearthLit: true,
      nearCampfire: false,
      coldImmunityTimer: 0,
      wearingMushroomCoat: false,
      wearingRaincoat: false,
    },
    'en'
  );
  assert.equal(warmDayEn.weatherLabel, 'Clear');

  // 2. Deep cold night outdoors -> Frio / Cold (<= 11°C)
  const coldNight = computeHudWeatherTemperature(
    {
      hourFloat: 2.0,
      weatherState: 'clear',
      rainIntensity: 0,
      inCrossroadsFog: false,
      inCabin: false,
      cabinHearthLit: false,
      nearCampfire: false,
      coldImmunityTimer: 0,
      wearingMushroomCoat: false,
      wearingRaincoat: false,
    },
    'pt-BR'
  );
  assert.equal(coldNight.weatherLabel, 'Frio');
  assert.equal(coldNight.tone, 'cold');
  assert.ok(coldNight.temperatureC <= 11);

  // 3. Light rain and heavy storm reflect weather label, tone, and cooler ambient temps
  const lightRain = computeHudWeatherTemperature(
    {
      hourFloat: 20.0,
      weatherState: 'light_rain',
      rainIntensity: 0.45,
      inCrossroadsFog: false,
      inCabin: false,
      cabinHearthLit: true,
      nearCampfire: false,
      coldImmunityTimer: 0,
      wearingMushroomCoat: false,
      wearingRaincoat: false,
    },
    'pt-BR'
  );
  assert.equal(lightRain.weatherLabel, 'Chuvoso');
  assert.equal(lightRain.tone, 'rain');

  const stormEn = computeHudWeatherTemperature(
    {
      hourFloat: 22.0,
      weatherState: 'heavy_rain',
      rainIntensity: 0.9,
      inCrossroadsFog: false,
      inCabin: false,
      cabinHearthLit: false,
      nearCampfire: false,
      coldImmunityTimer: 0,
      wearingMushroomCoat: false,
      wearingRaincoat: false,
    },
    'en'
  );
  assert.equal(stormEn.weatherLabel, 'Storm');
  assert.equal(stormEn.tone, 'storm');
  assert.ok(stormEn.temperatureC < lightRain.temperatureC);

  // 4. Crossroads fog switches label to Neblina / Foggy with cold tone
  const foggy = computeHudWeatherTemperature(
    {
      hourFloat: 21.0,
      weatherState: 'clear',
      rainIntensity: 0,
      inCrossroadsFog: true,
      inCabin: false,
      cabinHearthLit: true,
      nearCampfire: false,
      coldImmunityTimer: 0,
      wearingMushroomCoat: false,
      wearingRaincoat: false,
    },
    'pt-BR'
  );
  assert.equal(foggy.weatherLabel, 'Neblina');
  assert.equal(foggy.tone, 'cold');

  // 5. Mushroom Coat, lit cabin hearth, and campfire boost perceived temperature
  const mushroomWarm = computeHudWeatherTemperature(
    {
      hourFloat: 2.0,
      weatherState: 'clear',
      rainIntensity: 0,
      inCrossroadsFog: false,
      inCabin: false,
      cabinHearthLit: false,
      nearCampfire: false,
      coldImmunityTimer: 0,
      wearingMushroomCoat: true,
      wearingRaincoat: false,
    },
    'pt-BR'
  );
  assert.ok(mushroomWarm.temperatureC >= 18);
  assert.equal(mushroomWarm.weatherLabel, 'Limpo');

  const hearthWarm = computeHudWeatherTemperature(
    {
      hourFloat: 2.0,
      weatherState: 'clear',
      rainIntensity: 0,
      inCrossroadsFog: false,
      inCabin: true,
      cabinHearthLit: true,
      nearCampfire: false,
      coldImmunityTimer: 0,
      wearingMushroomCoat: false,
      wearingRaincoat: false,
    },
    'pt-BR'
  );
  assert.ok(hearthWarm.temperatureC >= 20);

  const campfireWarm = computeHudWeatherTemperature(
    {
      hourFloat: 2.0,
      weatherState: 'clear',
      rainIntensity: 0,
      inCrossroadsFog: false,
      inCabin: false,
      cabinHearthLit: false,
      nearCampfire: true,
      coldImmunityTimer: 0,
      wearingMushroomCoat: false,
      wearingRaincoat: false,
    },
    'pt-BR'
  );
  assert.ok(campfireWarm.temperatureC >= 23);

  // 6. Structural verification: exact top-left hierarchy order & frosted tutorial styling
  const hudPath = fileURLToPath(new URL('../components/GameHud.tsx', import.meta.url));
  const cssPath = fileURLToPath(new URL('../index.css', import.meta.url));
  const hudSrc = fs.readFileSync(hudPath, 'utf8');
  const cssSrc = fs.readFileSync(cssPath, 'utf8');

  const dayIdx = hudSrc.indexOf('{/* 1. Horário e Dia */}');
  const weatherIdx = hudSrc.indexOf('{/* 2. Clima e Temperatura */}');
  const urgentIdx = hudSrc.indexOf('{/* 3. Cronômetro de Pedidos Urgentes');
  const urgentGateIdx = hudSrc.indexOf('{urgentContracts.length > 0 && (', weatherIdx);
  assert.ok(dayIdx > 0 && weatherIdx > dayIdx && urgentIdx > weatherIdx && urgentGateIdx > urgentIdx);

  assert.match(cssSrc, /\.ps1-tutorial-frosted\s*\{[\s\S]*backdrop-filter:\s*blur\(12px\)/);
  const asideMatch = hudSrc.match(/<aside[\s\S]*?aria-label=\{tutorialView\.dayLabel\}[\s\S]*?>/);
  assert.ok(asideMatch);
  assert.ok(asideMatch[0].includes('ps1-tutorial-frosted'));
  assert.ok(!asideMatch[0].includes('bg-transparent'));
  assert.ok(hudSrc.includes('ps1-tutorial-frosted mt-1 cursor-pointer border-2 border-white'));
});

test('peaceful monster sightings cap at 3 through day 3 and scale up to 6 spaced slots from day 4 onward', () => {
  assert.equal(getMaxPeacefulSightingsForDay(1), 3);
  assert.equal(getMaxPeacefulSightingsForDay(2), 3);
  assert.equal(getMaxPeacefulSightingsForDay(3), 3);
  assert.equal(getMaxPeacefulSightingsForDay(4), 5);
  assert.equal(getMaxPeacefulSightingsForDay(5), 6);
  assert.equal(getMaxPeacefulSightingsForDay(8), 6);

  const makeRng = (seedInit: number) => {
    let seed = seedInit >>> 0;
    return () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 0x100000000;
    };
  };

  for (const day of [1, 2, 3, 4, 5, 7]) {
    const rng = makeRng(day * 97 + 13);
    const maxExpected = getMaxPeacefulSightingsForDay(day);
    let maxObservedRoute = 0;
    let maxObservedOffRoad = 0;

    for (let sample = 0; sample < 60; sample++) {
      const routeCount = rollSingleTripEncounterCount(day + 1, rng, 1, {
        day,
        tutorialCompleted: true,
      });
      assert.ok(
        routeCount >= 0 && routeCount <= maxExpected,
        `Day ${day} route count ${routeCount} must stay within 0..${maxExpected}`
      );
      maxObservedRoute = Math.max(maxObservedRoute, routeCount);

      const offRoadCount = rollOffRoadEncounterCount(day + 1, rng, 1, {
        day,
        tutorialCompleted: true,
      });
      assert.ok(
        offRoadCount >= 1 && offRoadCount <= maxExpected,
        `Day ${day} off-road count ${offRoadCount} must stay within 1..${maxExpected}`
      );
      maxObservedOffRoad = Math.max(maxObservedOffRoad, offRoadCount);

      const plan = generateRouteEncounterPlan(day + 1, rng, 1, {
        day,
        tutorialCompleted: true,
        direction: sample % 2 === 0 ? 'outbound' : 'inbound',
      });
      for (const tid of ['mushroom_skylight', 'mirror_bridge', 'willow_root'] as const) {
        const slots = plan[tid];
        assert.ok(slots.length <= maxExpected);
        let hostileCount = 0;
        for (let i = 0; i < slots.length; i++) {
          if (day <= 2) {
            assert.equal(
              isHostileArchetype(slots[i].archetype),
              false,
              `Day ${day} route encounters must remain peaceful`
            );
            assert.ok(PEACEFUL_MONSTER_ARCHETYPES.includes(slots[i].archetype));
          } else if (isHostileArchetype(slots[i].archetype)) {
            hostileCount += 1;
          }
          if (i > 0) {
            const gap = slots[i].triggerProgress - slots[i - 1].triggerProgress;
            assert.ok(
              gap >= 0.11,
              `Day ${day} route slots must remain spaced apart (gap=${gap.toFixed(3)})`
            );
          }
        }
        assert.ok(hostileCount <= 3, `Hostile encounters stay capped <= 3 on Day ${day}`);
      }

      const offRoadPlan = generateOffRoadEncounterPlan(day + 1, rng, 1, {
        day,
        tutorialCompleted: true,
      });
      assert.ok(offRoadPlan.length <= maxExpected);
      const offRoadHostiles = offRoadPlan.filter((s) => isHostileArchetype(s.archetype)).length;
      if (day <= 2) {
        assert.equal(offRoadHostiles, 0);
      } else {
        assert.ok(offRoadHostiles <= 3);
      }
      for (let i = 1; i < offRoadPlan.length; i++) {
        assert.ok(
          offRoadPlan[i].triggerTravelDist - offRoadPlan[i - 1].triggerTravelDist >= 25,
          `Off-road spawns on Day ${day} must not stack at the same distance`
        );
      }
    }

    assert.equal(maxObservedRoute, maxExpected, `Day ${day} reaches max ${maxExpected} route sightings`);
    assert.equal(
      maxObservedOffRoad,
      maxExpected,
      `Day ${day} reaches max ${maxExpected} off-road sightings`
    );
  }
});

test('nocturnal tension ambient sounds trigger spatial whispers, whistles, and bush noises outdoors at night and stop indoors or at dawn', () => {
  for (const expectedKind of [
    'distant_whisper',
    'eerie_whistle',
    'bush_rustle',
    'twig_crunch',
    'distant_footsteps',
  ] as const) {
    assert.ok(
      EARLY_NIGHT_SUSPENSE_VARIANTS.includes(expectedKind),
      `Expected ${expectedKind} in early night suspense variants`
    );
  }

  const baseNightOutside = {
    nightFactor: 0.85,
    escalation: 0.48,
    day: 1,
    completedDeliveriesCount: 0,
    inCabinSafeZone: false,
    inCabin: false,
    inShopInterior: false,
    inTownSanctuary: false,
    hasVisibleOrChasingMonster: false,
  };

  assert.equal(computeNightSuspenseProfile(baseNightOutside).active, true);
  assert.equal(computeNightSuspenseProfile({ ...baseNightOutside, nightFactor: 0.12 }).active, false);
  assert.equal(computeNightSuspenseProfile({ ...baseNightOutside, inCabin: true }).active, false);
  assert.equal(
    computeNightSuspenseProfile({ ...baseNightOutside, inCabinSafeZone: true }).active,
    false
  );
  assert.equal(
    computeNightSuspenseProfile({ ...baseNightOutside, inShopInterior: true }).active,
    false
  );
  assert.equal(
    computeNightSuspenseProfile({ ...baseNightOutside, inTownSanctuary: true }).active,
    false
  );

  const director = createNightSuspenseDirectorState(0.5);
  let seqIdx = 0;
  const seq = [0.22, 0.78, 0.12, 0.35, 0.61, 0.84];
  const detRand = () => {
    const v = seq[seqIdx % seq.length];
    seqIdx += 1;
    return v;
  };

  const graceTick = stepNightSuspenseDirector(director, baseNightOutside, 0.6, detRand);
  assert.equal(graceTick.trigger, null);
  assert.equal(graceTick.shouldStopImmediately, false);

  const firstTick = stepNightSuspenseDirector(director, baseNightOutside, 2.5, detRand);
  assert.ok(firstTick.trigger !== null);
  assert.equal(firstTick.shouldStopImmediately, false);

  const stopInsideShop = stepNightSuspenseDirector(
    director,
    { ...baseNightOutside, inShopInterior: true },
    0.1,
    detRand
  );
  assert.equal(stopInsideShop.trigger, null);
  assert.equal(stopInsideShop.shouldStopImmediately, true);

  stepNightSuspenseDirector(director, baseNightOutside, 10, detRand);
  const stopAtDawn = stepNightSuspenseDirector(
    director,
    { ...baseNightOutside, nightFactor: 0.08 },
    0.1,
    detRand
  );
  assert.equal(stopAtDawn.trigger, null);
  assert.equal(stopAtDawn.shouldStopImmediately, true);

  const listenerPos = { x: 12, y: 1.7, z: 40 };
  const listenerFwd = { x: 0, z: 1 };
  const leftWhisper = computeNightSuspenseSpatialParams(
    {
      kind: 'distant_whisper',
      stage: 'early',
      intensity: 0.35,
      gainScale: 0.9,
      angleRad: Math.PI * 0.5,
      distance: 14,
      variationSeed: 0.25,
      pitchScale: 0.91,
      volumeJitter: 0.88,
    },
    listenerPos,
    listenerFwd
  );
  const oppositeWhistle = computeNightSuspenseSpatialParams(
    {
      kind: 'eerie_whistle',
      stage: 'early',
      intensity: 0.35,
      gainScale: 0.9,
      angleRad: Math.PI * 1.5,
      distance: 22,
      variationSeed: 0.75,
      pitchScale: 1.12,
      volumeJitter: 1.1,
    },
    listenerPos,
    listenerFwd
  );
  assert.ok(leftWhisper.stereoPan * oppositeWhistle.stereoPan < 0, 'Opposite angles pan to opposite ears');
  assert.ok(leftWhisper.distanceAtten > oppositeWhistle.distanceAtten, 'Farther whistles attenuate more');
  assert.notEqual(leftWhisper.pitchScale, oppositeWhistle.pitchScale);

  const audio = new GameAudio();
  audio.setMuted(true);
  assert.doesNotThrow(() => {
    audio.playNightSuspenseSound3D({
      kind: 'distant_whisper',
      stage: 'early',
      intensity: 0.4,
      gainScale: 0.85,
      angleRad: 1.1,
      distance: 15,
      variationSeed: 0.4,
    });
    audio.updateNightSuspenseAudio(1.0, baseNightOutside);
    audio.stopNightSuspenseAudio();
  });
});

test('planting menu and all non-parchment menus use frosted dark panels with white borders instead of wood/brown backgrounds', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const root = process.cwd();

  const indexCss = fs.readFileSync(path.join(root, 'src/index.css'), 'utf8');
  assert.ok(!/\.ps1-wood-/.test(indexCss), 'index.css should not define legacy ps1-wood-* rules');
  assert.match(indexCss, /\.ps1-title-panel\s*\{[^}]*backdrop-filter:\s*blur\(12px\)/s);
  assert.match(indexCss, /\.ps1-title-panel\s*\{[^}]*border:\s*2px\s+solid\s+#ffffff/s);
  assert.match(indexCss, /\.ps1-tutorial-frosted\s*\{[^}]*backdrop-filter:\s*blur\(12px\)/s);

  const standardizedComponents = [
    'src/components/CabinStationModal.tsx',
    'src/components/TownDialogueModal.tsx',
    'src/components/AchievementsModal.tsx',
    'src/components/GameModals.tsx',
    'src/components/ErrorBoundary.tsx',
    'src/components/PhotoGalleryModal.tsx',
    'src/components/GameHud.tsx',
    'src/components/TownCrystalsOverlay.tsx',
  ];

  for (const relPath of standardizedComponents) {
    const src = fs.readFileSync(path.join(root, relPath), 'utf8');
    assert.ok(!/ps1-wood-/.test(src), `${relPath} must not reference ps1-wood-* classes`);
    assert.ok(
      !/bg-\[#(?:241409|1c0f07|2c190c|382113|4a2b18|6e3a20|2a170c|1a0e06|160c05|9f7549|1a110a)\]/.test(src),
      `${relPath} must not use legacy brown/wood container backgrounds`
    );
  }

  const cabinModalSrc = fs.readFileSync(path.join(root, 'src/components/CabinStationModal.tsx'), 'utf8');
  const plantBedSection = cabinModalSrc.slice(cabinModalSrc.indexOf('if (isPlantBedOpen)'));
  assert.ok(
    plantBedSection.includes('ps1-title-panel') && plantBedSection.includes('ps1-title-btn'),
    'Planting menu should use ps1-title-panel and ps1-title-btn'
  );
  assert.ok(
    cabinModalSrc.includes('ParchmentScrollFrame'),
    'Cabin order board should preserve ParchmentScrollFrame identity'
  );

  const townModalSrc = fs.readFileSync(path.join(root, 'src/components/TownDialogueModal.tsx'), 'utf8');
  assert.ok(
    townModalSrc.includes('ps1-title-panel') && townModalSrc.includes('ps1-title-box'),
    'Town shop and delivery modals should use ps1-title-panel and ps1-title-box'
  );

  const gallerySrc = fs.readFileSync(path.join(root, 'src/components/PhotoGalleryModal.tsx'), 'utf8');
  assert.ok(
    gallerySrc.includes('ps1-title-panel') && gallerySrc.includes('ps1-title-btn-selected'),
    'Photo gallery modal should use frosted dark panel with white border styling'
  );

  const crystalSrc = fs.readFileSync(path.join(root, 'src/components/TownCrystalsOverlay.tsx'), 'utf8');
  assert.ok(
    crystalSrc.includes('ps1-tutorial-frosted') && crystalSrc.includes('border-white'),
    'Town crystals overlay hint banner should use frosted dark panel with white border'
  );
});

test('protagonist model uses compact quad-faceted plum chibi body, eye-level flush glowing eyes, grounded crouch, wizard-mushroom hat with 13 pendants, refitted backpack & belt, and non-clipping coats', () => {
  assert.equal(PROTAGONIST_PENDANT_COUNT, 13);
  assert.equal(PROTAGONIST_BELT_ITEM_COUNT, 5);
  assert.equal(
    PROTAGONIST_EYE_HEIGHT,
    1.08,
    `Protagonist eye height (${PROTAGONIST_EYE_HEIGHT}) must match 1.08m`
  );
  assert.equal(
    PROTAGONIST_EYE_HEIGHT,
    PLAYER_EYE_HEIGHT,
    `Protagonist eye height (${PROTAGONIST_EYE_HEIGHT}) must match first-person PLAYER_EYE_HEIGHT (${PLAYER_EYE_HEIGHT})`
  );
  assert.ok(
    PROTAGONIST_EYE_HEIGHT > 1.00 && PROTAGONIST_EYE_HEIGHT < 1.15,
    `Protagonist eye height (${PROTAGONIST_EYE_HEIGHT}) stays aligned with slightly elongated torso proportions`
  );
  assert.ok(
    PROTAGONIST_HEIGHT > 1.60 && PROTAGONIST_HEIGHT < 1.82,
    `Protagonist (${PROTAGONIST_HEIGHT}) fits cleanly inside the cabin and full-body mirror frame`
  );
  assert.ok(
    PROTAGONIST_CAP_BASE_Y <= 0.22 && PROTAGONIST_CAP_BASE_Y >= 0.19,
    `Mushroom hat (${PROTAGONIST_CAP_BASE_Y}) seats snugly and deeply on the upper head`
  );

  const model = buildProtagonistModel();
  try {
    assert.equal(model.pendants.length, 13);
    assert.equal(model.beltItems.length, 5);
    assert.ok(model.backpackGroup && model.beltGroup && model.beltBuckle);
    assert.ok(model.eyeL && model.eyeR);
    assert.ok(model.eyeL.position.z < 0 && model.eyeR.position.z < 0, 'Eyes face forward (-Z)');
    assert.ok(model.eyeL.position.x < 0 && model.eyeR.position.x > 0, 'Eyes sit left/right symmetrically');
    const eyeMat = model.eyeL.material as THREE.MeshBasicMaterial;
    assert.equal(eyeMat.color.getHex(), 0xffe666, 'Eyes are glowing warm yellow');

    // Head & torso must be non-indexed flat-faceted meshes with baked plum-black vertex colors for the PS1 Gouraud shader
    const headMesh = model.group.getObjectByName('protagonist_head_mesh') as THREE.Mesh | undefined;
    const torsoMesh = model.group.getObjectByName('protagonist_torso_mesh') as THREE.Mesh | undefined;
    assert.ok(headMesh && torsoMesh, 'Head and torso meshes exist');
    assert.equal(headMesh.geometry.index, null, 'Head geometry is non-indexed for crisp PS1 facets');
    assert.equal(torsoMesh.geometry.index, null, 'Torso geometry is non-indexed for crisp PS1 facets');
    assert.ok(headMesh.geometry.attributes.color, 'Head geometry carries baked per-facet plum vertex colors');
    assert.ok(torsoMesh.geometry.attributes.color, 'Torso geometry carries baked per-facet plum vertex colors');
    assert.ok(headMesh.geometry.attributes.aFacetCenter, 'Head geometry carries per-facet aFacetCenter centroids');
    assert.ok(torsoMesh.geometry.attributes.aFacetCenter, 'Torso geometry carries per-facet aFacetCenter centroids');

    // Neutral standing pose: eyes align strictly with PROTAGONIST_EYE_HEIGHT, sit flush on the front face, and feet rest flush at y = 0
    model.updatePose({
      elapsed: 0,
      walkDistance: 0,
      horizontalSpeed: 0,
      sprinting: false,
      crouching: false,
      crouchAmount: 0,
    });
    model.group.updateMatrixWorld(true);
    const eyePosL = new THREE.Vector3();
    const eyePosR = new THREE.Vector3();
    model.eyeL.getWorldPosition(eyePosL);
    model.eyeR.getWorldPosition(eyePosR);
    assert.ok(
      Math.abs(eyePosL.y - PROTAGONIST_EYE_HEIGHT) < 0.002 &&
        Math.abs(eyePosR.y - PROTAGONIST_EYE_HEIGHT) < 0.002,
      `Standing eyes (${eyePosL.y.toFixed(4)}) must match PROTAGONIST_EYE_HEIGHT (${PROTAGONIST_EYE_HEIGHT})`
    );
    const headBox = new THREE.Box3().setFromObject(headMesh);
    const headSize = new THREE.Vector3();
    const torsoSize = new THREE.Vector3();
    headBox.getSize(headSize);
    new THREE.Box3().setFromObject(torsoMesh).getSize(torsoSize);
    assert.ok(
      eyePosL.y < (headBox.min.y + headBox.max.y) * 0.5,
      `Eyes (${eyePosL.y.toFixed(4)}) sit in the lower half of the chibi head`
    );
    assert.ok(
      headSize.y >= headSize.x * 0.82 && headSize.y <= headSize.x * 1.10,
      `Head stays rounded and compact without vertical stretching (W=${headSize.x.toFixed(3)}, H=${headSize.y.toFixed(3)})`
    );
    assert.equal(PROTAGONIST_TORSO_BASE_Y, 0.275, 'Leg height remains unchanged at 0.275m torso base');
    assert.ok(
      torsoSize.x < headSize.x * 0.75 && torsoSize.y > 0.56 && torsoSize.y < 0.68,
      `Torso is slightly elongated while staying compact and rounded (torsoW=${torsoSize.x.toFixed(3)}, torsoH=${torsoSize.y.toFixed(3)}, legsH=${PROTAGONIST_TORSO_BASE_Y})`
    );
    const faceRay = new THREE.Raycaster(new THREE.Vector3(eyePosL.x, eyePosL.y, -2), new THREE.Vector3(0, 0, 1));
    const faceHit = faceRay.intersectObject(headMesh, false)[0];
    assert.ok(faceHit, 'Front head facet exists directly behind eye');
    const eyeBoxL = new THREE.Box3().setFromObject(model.eyeL);
    assert.ok(
      eyeBoxL.min.z < faceHit.point.z - 0.005 && eyeBoxL.max.z > faceHit.point.z + 0.002,
      `Eyes sit flush on front head facet without floating or burying (eyeZ=[${eyeBoxL.min.z.toFixed(4)}, ${eyeBoxL.max.z.toFixed(4)}], faceZ=${faceHit.point.z.toFixed(4)})`
    );
    const eyeNormals = new Set<string>();
    for (const sx of [eyeBoxL.min.x, eyePosL.x, eyeBoxL.max.x]) {
      for (const sy of [eyeBoxL.min.y + 0.002, eyePosL.y, eyeBoxL.max.y - 0.002]) {
        faceRay.set(new THREE.Vector3(sx, sy, -2), new THREE.Vector3(0, 0, 1));
        const h = faceRay.intersectObject(headMesh, false)[0];
        assert.ok(h && h.face, 'Front head facet covers entire eye quad');
        eyeNormals.add(h.face.normal.toArray().map((n) => n.toFixed(3)).join(','));
      }
    }
    assert.equal(eyeNormals.size, 1, 'Eye rests cleanly on a single coplanar front facet without straddling creases');

    const footL = model.kneeLPivot.getObjectByName('protagonist_foot_l') as THREE.Mesh | undefined;
    const rcShell = model.raincoatGroup.getObjectByName('protagonist_raincoat_shell') as THREE.Mesh;
    const mcShell = model.mushroomCoatGroup.getObjectByName('protagonist_mushroom_coat_shell') as THREE.Mesh;
    assert.ok(footL, 'Left foot mesh exists');
    const footBox = new THREE.Box3();
    const hemBox = new THREE.Box3();
    for (const cAmt of [0, 0.5, 1]) {
      model.updatePose({
        elapsed: 0,
        walkDistance: 0,
        horizontalSpeed: 0,
        sprinting: false,
        crouching: cAmt >= 0.5,
        crouchAmount: cAmt,
      });
      model.group.updateMatrixWorld(true);
      footBox.setFromObject(footL);
      assert.ok(
        Math.abs(footBox.min.y) < 0.025,
        `Foot sole stays grounded at crouchAmount=${cAmt} (minY=${footBox.min.y.toFixed(4)})`
      );
      hemBox.setFromObject(rcShell);
      assert.ok(hemBox.min.y > 0.02, `Raincoat hem stays above floor at crouchAmount=${cAmt} (minY=${hemBox.min.y.toFixed(4)})`);
      hemBox.setFromObject(mcShell);
      assert.ok(hemBox.min.y > 0.02, `Mushroom coat hem stays above floor at crouchAmount=${cAmt} (minY=${hemBox.min.y.toFixed(4)})`);
    }
    const flatFacetMats = new Set<THREE.Material>([
      torsoMesh.material as THREE.Material,
      rcShell.material as THREE.Material,
      mcShell.material as THREE.Material,
    ]);
    model.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh && flatFacetMats.has(obj.material as THREE.Material)) {
        assert.ok(obj.geometry.attributes.aFacetCenter, `Flat-faceted mesh ${obj.name || '(unnamed)'} defines aFacetCenter`);
      }
    });
    model.eyeL.getWorldPosition(eyePosL);
    assert.ok(
      eyePosL.y < PROTAGONIST_EYE_HEIGHT - 0.14 &&
        Math.abs(eyePosL.y - PLAYER_CROUCH_EYE_HEIGHT) < 0.05,
      `Crouched eyes (${eyePosL.y.toFixed(4)}) lower cleanly and track PLAYER_CROUCH_EYE_HEIGHT (${PLAYER_CROUCH_EYE_HEIGHT})`
    );

    // Outward normals on torso & coat LatheGeometry shells
    for (const meshName of [
      'protagonist_torso_mesh',
      'protagonist_raincoat_shell',
      'protagonist_mushroom_coat_shell',
    ]) {
      const mesh = model.group.getObjectByName(meshName) as THREE.Mesh | undefined;
      assert.ok(mesh, `${meshName} exists`);
      const pos = mesh.geometry.attributes.position;
      const norm = mesh.geometry.attributes.normal;
      let outwardCount = 0;
      let checked = 0;
      for (let i = 0; i < pos.count; i++) {
        const r = Math.hypot(pos.getX(i), pos.getZ(i));
        if (r > 0.1) {
          checked++;
          const radialDot = pos.getX(i) * norm.getX(i) + pos.getZ(i) * norm.getZ(i);
          if (radialDot > 0) outwardCount++;
        }
      }
      assert.ok(checked > 0 && outwardCount === checked, `${meshName} normals must point outward`);
    }

    // Wizard-mushroom hat details, outward normals (relative to curved centerline), downward gills, and asymmetric shape
    const capDome = model.capGroup.getObjectByName('protagonist_cap_dome') as THREE.Mesh | undefined;
    const capGills = model.capGroup.getObjectByName('protagonist_cap_gills') as THREE.Mesh | undefined;
    assert.ok(capDome, 'Wizard-mushroom cap dome exists');
    assert.ok(capGills, 'Pleated cream underside gills exist');
    assert.ok(model.capGroup.getObjectByName('protagonist_hat_rope'), 'Braided rope band exists');
    assert.ok(model.capGroup.getObjectByName('protagonist_hat_brooch'), 'Circular brooch exists');
    assert.ok(model.capGroup.getObjectByName('protagonist_hat_gem'), 'Purple gem exists');
    assert.ok(model.capGroup.getObjectByName('protagonist_cap_relief'), '3D relief spots & mini-mushrooms exist');

    const capPos = capDome.geometry.attributes.position;
    const capUv = capDome.geometry.attributes.uv;
    const capNorm = capDome.geometry.attributes.normal;
    const cl = new THREE.Vector3();
    let capOutward = 0;
    let capChecked = 0;
    let maxCapAbsX = 0;
    let maxCapAbsZ = 0;
    for (let i = 0; i < capPos.count; i++) {
      const u = capUv.getY(i);
      const px = capPos.getX(i);
      const py = capPos.getY(i);
      const pz = capPos.getZ(i);
      maxCapAbsX = Math.max(maxCapAbsX, Math.abs(px));
      maxCapAbsZ = Math.max(maxCapAbsZ, Math.abs(pz));
      evalWizardHatCenterline(u, cl);
      const dx = px - cl.x;
      const dz = pz - cl.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.04) {
        capChecked++;
        const dot = dx * capNorm.getX(i) + dz * capNorm.getZ(i) + (u >= 0.03 ? Math.max(0, capNorm.getY(i)) * 0.2 : 0);
        if (dot > 0 || (u >= 0.03 && capNorm.getY(i) > 0.4)) capOutward++;
      }
      // Crown stays strictly outside the sculpted chibi headMesh
      if (u >= 0.22 && u <= 0.72) {
        const headCy = PROTAGONIST_HEAD_CENTER_Y - PROTAGONIST_CAP_BASE_Y;
        const headCz = headMesh.position.z - model.capGroup.position.z;
        const hd = Math.hypot(
          px / PROTAGONIST_HEAD_RADII.x,
          (py - headCy) / PROTAGONIST_HEAD_RADII.y,
          (pz - headCz) / PROTAGONIST_HEAD_RADII.z
        );
        assert.ok(hd > 1.05, `Hat crown at u=${u.toFixed(2)} encloses head without clipping (d=${hd.toFixed(3)})`);
      }
    }
    assert.ok(capChecked > 0 && capOutward === capChecked, 'Wizard-mushroom hat normals point outward/upward');
    assert.ok(maxCapAbsX <= PROTAGONIST_CAP_RADIUS + 0.005, `Hat X extent (${maxCapAbsX.toFixed(3)}) stays within PROTAGONIST_CAP_RADIUS`);
    assert.ok(maxCapAbsZ <= PROTAGONIST_CAP_RADIUS + 0.005, `Hat Z extent (${maxCapAbsZ.toFixed(3)}) stays within PROTAGONIST_CAP_RADIUS`);

    const gillNorm = capGills.geometry.attributes.normal;
    let gillDown = 0;
    for (let i = 0; i < gillNorm.count; i++) {
      if (gillNorm.getY(i) < 0) gillDown++;
    }
    assert.ok(gillDown / gillNorm.count > 0.9, 'Underside gills normals face predominantly downward');

    // Pointed tip bends asymmetrically right (+X) and back (+Z); front-left brim arches higher than front-right
    const tip = evalWizardHatCenterline(1);
    assert.ok(tip.x > 0.25 && tip.z > 0.05, 'Wizard crown tip curves right and slightly backward');
    const brimFrontLeft = evalWizardHatSurface(0.03, (-135 * Math.PI) / 180);
    const brimFrontCenter = evalWizardHatSurface(0.03, (-90 * Math.PI) / 180);
    const brimFrontRight = evalWizardHatSurface(0.03, (-46 * Math.PI) / 180);
    assert.ok(brimFrontLeft.y > brimFrontRight.y + 0.04, 'Front-left brim arches higher than dipped front-right brim');
    const capWorldBaseY = PROTAGONIST_TORSO_BASE_Y + PROTAGONIST_HEAD_BASE_Y + PROTAGONIST_CAP_BASE_Y;
    assert.ok(capWorldBaseY + brimFrontCenter.y > PROTAGONIST_EYE_HEIGHT + 0.06, 'Front brim clears both yellow eyes');

    // Pendant variety, unobstructed eye window, and vertical/box clearance above backpack & folded hood/mantle
    const kinds = new Set(model.pendants.map((p) => p.kind));
    for (const req of ['mushroom', 'tassel', 'mushroom_tassel', 'brooch_ribbon', 'brooch_mushroom'] as const) {
      assert.ok(kinds.has(req), `Hat includes ${req} pendant`);
    }
    const rcHood = model.raincoatGroup.getObjectByName('protagonist_raincoat_hood') as THREE.Mesh;
    const mcMantle = model.mushroomCoatGroup.getObjectByName('protagonist_mushroom_coat_mantle') as THREE.Mesh;
    model.updatePose({ elapsed: 0, walkDistance: 0, horizontalSpeed: 0, sprinting: false, crouching: false });
    model.group.updateMatrixWorld(true);
    const packBoxStand = new THREE.Box3().setFromObject(model.backpackGroup);
    const rcHoodBoxStand = new THREE.Box3().setFromObject(rcHood);
    const mcMantleBoxStand = new THREE.Box3().setFromObject(mcMantle);
    const headBoxStand = new THREE.Box3().setFromObject(headMesh);
    const armLBoxStand = new THREE.Box3().setFromObject(model.armLPivot);
    const armRBoxStand = new THREE.Box3().setFromObject(model.armRPivot);
    const rcShellBoxStand = new THREE.Box3().setFromObject(rcShell);
    const mcShellBoxStand = new THREE.Box3().setFromObject(mcShell);
    const pendBox = new THREE.Box3();
    for (const p of model.pendants) {
      if (p.pivot.position.z < -0.15) {
        assert.ok(Math.abs(p.pivot.position.x) > 0.15, `Front pendant ${p.pivot.name} does not block eyes (x=${p.pivot.position.x.toFixed(3)})`);
      }
      pendBox.setFromObject(p.pivot);
      assert.ok(
        pendBox.min.y > packBoxStand.max.y &&
          !pendBox.intersectsBox(packBoxStand) &&
          !pendBox.intersectsBox(rcHoodBoxStand) &&
          !pendBox.intersectsBox(mcMantleBoxStand) &&
          !pendBox.intersectsBox(rcShellBoxStand) &&
          !pendBox.intersectsBox(mcShellBoxStand) &&
          !pendBox.intersectsBox(armLBoxStand) &&
          !pendBox.intersectsBox(armRBoxStand) &&
          !pendBox.intersectsBox(headBoxStand),
        `Pendant ${p.pivot.name} stays clear of head, arms, backpack, and coats (minY=${pendBox.min.y.toFixed(3)})`
      );
    }

    // Radial coat clearance over torso at every sampled height
    for (let y = 0.02; y <= 0.60; y += 0.02) {
      const rt = sampleProtagonistSurfaceRadius('torso', y);
      const rr = sampleProtagonistSurfaceRadius('raincoat', y);
      const rm = sampleProtagonistSurfaceRadius('mushroom', y);
      assert.ok(rr - rt >= 0.044, `Raincoat clears torso at y=${y.toFixed(2)} (gap=${(rr - rt).toFixed(4)})`);
      assert.ok(rm - rt >= 0.052, `Mushroom coat clears torso at y=${y.toFixed(2)} (gap=${(rm - rt).toFixed(4)})`);
    }

    // Front buttons/toggles strictly outside flat front coat panel
    for (const [grp, layer] of [
      [model.raincoatGroup, 'raincoat'],
      [model.mushroomCoatGroup, 'mushroom'],
    ] as const) {
      const fasteners = grp.children.filter(
        (c) => c instanceof THREE.Mesh && c.position.z < -0.15
      );
      assert.equal(fasteners.length, 3, `${layer} has 3 front fasteners`);
      for (const f of fasteners) {
        const surfZ = sampleProtagonistFlatPanelZ(layer, f.position.y, 'front');
        assert.ok(
          f.position.z < surfZ - 0.01,
          `${layer} fastener at y=${f.position.y} sits strictly outside front coat surface`
        );
      }
    }

    // Coat visibility toggling (raincoat priority) + outward belt/backpack/arm refitting
    assert.equal(model.raincoatGroup.visible, false);
    assert.equal(model.mushroomCoatGroup.visible, false);
    const barePackZ = model.backpackGroup.position.z;
    const bareBuckleZ = model.beltBuckle.position.z;
    const bareArmX = model.armRPivot.position.x;

    const assertGearClearsLayer = (layer: 'torso' | 'raincoat' | 'mushroom') => {
      const beltR = sampleProtagonistSurfaceRadius(layer, PROTAGONIST_BELT_Y);
      const frontPanelZ = sampleProtagonistFlatPanelZ(layer, PROTAGONIST_BELT_Y, 'front');
      assert.ok(
        model.beltBuckle.position.z < frontPanelZ - 0.015,
        `Belt buckle clears ${layer} front surface`
      );
      for (const item of model.beltItems) {
        const normEllipse = Math.hypot(
          item.pivot.position.x / (beltR * PROTAGONIST_TORSO_SCALE.x),
          item.pivot.position.z / (beltR * PROTAGONIST_TORSO_SCALE.z)
        );
        assert.ok(normEllipse > 1.05, `Belt item ${item.id} pivot sits outside ${layer} waist`);
      }
      for (let y = 0.29; y <= 0.50; y += 0.02) {
        const packFrontZ = model.backpackGroup.position.z + (0.395 - y) * Math.tan(0.15);
        const surfZ = sampleProtagonistFlatPanelZ(layer, y, 'back');
        assert.ok(
          packFrontZ > surfZ + 0.005,
          `Backpack front clears ${layer} back at y=${y.toFixed(2)} (gap=${(packFrontZ - surfZ).toFixed(4)})`
        );
      }
    };

    assertGearClearsLayer('torso');

    model.syncEquipment(true, false);
    model.group.updateMatrixWorld(true);
    assert.equal(model.raincoatGroup.visible, true);
    assert.equal(model.raincoatSleeveL.visible, true);
    assert.equal(model.mushroomCoatGroup.visible, false);
    assert.ok(model.backpackGroup.position.z > barePackZ + 0.035, 'Backpack shifts outward for raincoat');
    assert.ok(model.beltBuckle.position.z < bareBuckleZ - 0.035, 'Belt buckle shifts outward for raincoat');
    assert.ok(model.armRPivot.position.x > bareArmX + 0.06, 'Arm pivots shift outward for raincoat sleeves');
    assertGearClearsLayer('raincoat');
    const packBoxRain = new THREE.Box3().setFromObject(model.backpackGroup);
    const rcHoodBox = new THREE.Box3().setFromObject(rcHood);
    assert.ok(
      rcHoodBox.min.y > packBoxRain.max.y && !rcHoodBox.intersectsBox(packBoxRain),
      `Raincoat folded hood (${rcHoodBox.min.y.toFixed(3)}) rests cleanly above tilted backpack top (${packBoxRain.max.y.toFixed(3)})`
    );

    model.syncEquipment(false, true);
    model.group.updateMatrixWorld(true);
    assert.equal(model.raincoatGroup.visible, false);
    assert.equal(model.mushroomCoatGroup.visible, true);
    assert.equal(model.mushroomSleeveR.visible, true);
    assert.ok(model.backpackGroup.position.z > barePackZ + 0.042, 'Backpack shifts outward for mushroom coat');
    assert.ok(model.beltBuckle.position.z < bareBuckleZ - 0.042, 'Belt buckle shifts outward for mushroom coat');
    assert.ok(model.armRPivot.position.x > bareArmX + 0.07, 'Arm pivots shift outward for mushroom sleeves');
    assertGearClearsLayer('mushroom');
    const packBoxMush = new THREE.Box3().setFromObject(model.backpackGroup);
    const mcMantleBox = new THREE.Box3().setFromObject(mcMantle);
    assert.ok(
      mcMantleBox.min.y > packBoxMush.max.y && !mcMantleBox.intersectsBox(packBoxMush),
      `Mushroom coat mantle (${mcMantleBox.min.y.toFixed(3)}) rests cleanly above tilted backpack top (${packBoxMush.max.y.toFixed(3)})`
    );

    model.syncEquipment(true, true);
    assert.equal(model.raincoatGroup.visible, true);
    assert.equal(model.mushroomCoatGroup.visible, false);

    // Pose responsiveness: idle -> walk -> crouch + swaying belt items
    const idle = evaluateProtagonistPose({
      elapsed: 0.4,
      walkDistance: 0,
      horizontalSpeed: 0,
      sprinting: false,
      crouching: false,
    });
    const walk = evaluateProtagonistPose({
      elapsed: 0.4,
      walkDistance: 0.7,
      horizontalSpeed: 4.0,
      sprinting: false,
      crouching: false,
    });
    const crouch = evaluateProtagonistPose({
      elapsed: 0.4,
      walkDistance: 0,
      horizontalSpeed: 0,
      sprinting: false,
      crouching: true,
    });
    assert.ok(Math.abs(walk.legLRotX - walk.legRRotX) > 0.5, 'Walking alternates left and right legs');
    assert.ok(Math.abs(walk.torsoRoll) > 0.02, 'Walking adds subtle chibi waddle roll');
    assert.ok(walk.torsoYaw !== 0, 'Walking adds subtle counter-twist matching ANDANDO frames');
    assert.ok(walk.beltItemSwingBase > idle.beltItemSwingBase * 2, 'Belt items swing more while walking');
    assert.ok(crouch.bodyOffsetY < idle.bodyOffsetY && crouch.bodyOffsetY > -0.42, 'Crouch lowers body analytically');
    assert.ok(crouch.legLRotX > 0.5 && crouch.kneeLRotX < -1.0, 'Crouch bends thighs forward (+X) and knees backward (-X)');
    assert.ok(crouch.armLRotX > 0.1, 'Crouch reaches arms slightly forward (+X)');

    model.updatePose({
      elapsed: 0,
      walkDistance: 0,
      horizontalSpeed: 0,
      sprinting: false,
      crouching: false,
    });
    const idleBeltRotZ = model.beltItems[1].pivot.rotation.z;
    model.updatePose({
      elapsed: 1.2,
      walkDistance: 2.1,
      horizontalSpeed: 5.0,
      sprinting: true,
      crouching: false,
      turnDeltaYaw: 0.12,
    });
    assert.ok(Math.abs(model.capGroup.rotation.z) > 0.01, 'Hat rolls subtly on turns and movement');
    assert.ok(
      Math.abs(model.beltItems[1].pivot.rotation.z - idleBeltRotZ) > 0.02,
      'Belt items sway when running and turning'
    );
  } finally {
    model.dispose();
  }
});

test('deep performance optimizations: hardware quality auto-detection, mirror RT scaling, lightweight crystal materials, far-town throttling, and engine loop gates', async () => {
  const {
    computeMirrorRtSize,
    detectRecommendedGraphicsQuality,
    hasStoredGraphicsQuality,
    GRAPHICS_QUALITY_KEY,
  } = await import('./ps1Config');
  const { buildTownCrystalsDisplay } = await import('./townCrystals');

  // 1. Hardware-aware quality detection & storage detection
  assert.equal(detectRecommendedGraphicsQuality({ isSoftwareGl: true }), 'low');
  assert.equal(detectRecommendedGraphicsQuality({ deviceMemory: 2, hardwareConcurrency: 4 }), 'low');
  assert.equal(
    detectRecommendedGraphicsQuality({
      deviceMemory: 4,
      hardwareConcurrency: 4,
      isCoarsePointer: true,
      viewportWidth: 390,
      viewportHeight: 844,
    }),
    'low'
  );
  assert.equal(
    detectRecommendedGraphicsQuality({
      deviceMemory: 4,
      hardwareConcurrency: 8,
      isCoarsePointer: false,
      viewportWidth: 1280,
      viewportHeight: 720,
    }),
    'medium'
  );
  assert.equal(
    detectRecommendedGraphicsQuality({
      deviceMemory: 8,
      hardwareConcurrency: 8,
      isCoarsePointer: false,
      viewportWidth: 1920,
      viewportHeight: 1080,
    }),
    'high'
  );

  const memStore = new Map<string, string>();
  const mockStore = { getItem: (k: string) => memStore.get(k) ?? null };
  assert.equal(hasStoredGraphicsQuality(mockStore), false);
  memStore.set(GRAPHICS_QUALITY_KEY, 'medium');
  assert.equal(hasStoredGraphicsQuality(mockStore), true);

  // 2. Mirror render target scaling reduces resolution smoothly across quality tiers
  const highMirror = computeMirrorRtSize(426, 240, 'high');
  const medMirror = computeMirrorRtSize(320, 180, 'medium');
  const lowMirror = computeMirrorRtSize(256, 192, 'low');
  assert.ok(highMirror.width > medMirror.width && medMirror.width > lowMirror.width);
  assert.ok(highMirror.height > medMirror.height && medMirror.height >= lowMirror.height);

  // 3. Town crystals use lightweight MeshLambertMaterial instead of PBR MeshPhysicalMaterial/MeshStandardMaterial and disable idle lights
  const trackedGeos: THREE.BufferGeometry[] = [];
  const trackedMats: THREE.Material[] = [];
  const makeMockMat = (params: THREE.MeshLambertMaterialParameters = {}) => {
    const m = new THREE.MeshLambertMaterial(params);
    trackedMats.push(m);
    return m;
  };
  const mockMats = {
    makeMat: makeMockMat,
    barkMat: makeMockMat({ color: 0x4b3424 }),
    cabinWallMat: makeMockMat({ color: 0x704a2b }),
    brassMat: makeMockMat({ color: 0xd4ad4f }),
  } as unknown as Parameters<typeof buildTownCrystalsDisplay>[0];
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const crystals = buildTownCrystalsDisplay(
    mockMats,
    (g) => {
      trackedGeos.push(g);
      return g;
    },
    (m) => {
      trackedMats.push(m);
      return m;
    },
    (t) => t,
    hitMat
  );
  let physicalOrStandardCount = 0;
  let lambertCount = 0;
  const crystalPointLights: THREE.PointLight[] = [];
  crystals.group.traverse((obj) => {
    if (obj instanceof THREE.PointLight) crystalPointLights.push(obj);
    if (obj instanceof THREE.Mesh) {
      const m = obj.material;
      if (m instanceof THREE.MeshPhysicalMaterial || m instanceof THREE.MeshStandardMaterial) {
        physicalOrStandardCount++;
      } else if (m instanceof THREE.MeshLambertMaterial) {
        lambertCount++;
      }
    }
  });
  assert.equal(physicalOrStandardCount, 0);
  assert.ok(lambertCount > 0);
  crystals.updateAnimation(0.016, 1.0, 0);
  assert.ok(crystalPointLights.every((l) => l.intensity === 0));
  crystals.updateAnimation(0.016, 1.0, 1.0);
  assert.ok(crystalPointLights.every((l) => l.intensity > 0));
  crystals.dispose();
  trackedGeos.forEach((g) => g.dispose());
  trackedMats.forEach((m) => m.dispose());
  hitMat.dispose();

  // 4. Engine, worldBuilder, and townBuilder optimization invariants
  const engineSrc = fs.readFileSync(fileURLToPath(new URL('./engine.ts', import.meta.url)), 'utf8');
  const worldSrc = fs.readFileSync(fileURLToPath(new URL('./worldBuilder.ts', import.meta.url)), 'utf8');
  const townSrc = fs.readFileSync(fileURLToPath(new URL('./townBuilder.ts', import.meta.url)), 'utf8');

  assert.ok(engineSrc.includes("addEventListener('webglcontextrestored'"));
  assert.ok(engineSrc.includes("removeEventListener('webglcontextrestored'"));
  assert.ok(engineSrc.includes('const activeSimulation = this.mode === \'playing\' || this.mode === \'title\';'));
  assert.ok(engineSrc.includes('this.mirrorFrameCounter = (this.mirrorFrameCounter + 1) % interval;'));
  assert.equal(worldSrc.includes('.castShadow = true'), false);
  assert.equal(worldSrc.includes('.receiveShadow = true'), false);
  assert.ok(worldSrc.includes('fallingLeafGroundY'));
  assert.ok(townSrc.includes('FAR_TOWN_STEP_INTERVAL'));
});


test('cabin mirror collider sits unobstructed between bed and doorway and framing aligns eye level while keeping full body and mushroom hat inside glass', () => {
  const colliders = createStaticColliders();
  const hasMirrorCollider = colliders.some(
    (c) =>
      c.minX === CABIN_MIRROR_COLLIDER.minX &&
      c.maxX === CABIN_MIRROR_COLLIDER.maxX &&
      c.minZ === CABIN_MIRROR_COLLIDER.minZ &&
      c.maxZ === CABIN_MIRROR_COLLIDER.maxZ
  );
  assert.ok(hasMirrorCollider, 'CABIN_MIRROR_COLLIDER is included in createStaticColliders()');

  // Clear of bed (maxX = -1.75) and front doorway opening (x in [-0.80, +0.80])
  assert.ok(CABIN_MIRROR_COLLIDER.minX > -1.75, 'Mirror does not overlap the bed collider');
  assert.ok(CABIN_MIRROR_COLLIDER.maxX < -0.80, 'Mirror does not obstruct the cabin doorway');
  assert.ok(CABIN_MIRROR_LOCAL.z < 3.2, 'Mirror stands inside the front cabin wall');
  assert.equal(MIRROR_INSPECT_EYE_HEIGHT, PROTAGONIST_EYE_HEIGHT, 'Inspection camera height matches PROTAGONIST_EYE_HEIGHT');
  assert.equal(MIRROR_INSPECT_EYE_HEIGHT, PLAYER_EYE_HEIGHT, 'Inspection camera height matches PLAYER_EYE_HEIGHT with zero vertical jump');
  assert.equal(MIRROR_INSPECT_LOOK_Y, PROTAGONIST_EYE_HEIGHT, 'Inspection look target matches PROTAGONIST_EYE_HEIGHT for level eye-to-eye gaze');
  assert.ok(MIRROR_INSPECT_FOV >= 44 && MIRROR_INSPECT_FOV <= 60, 'Mirror inspection uses gentle zoom FOV');

  const glassBot = CABIN_MIRROR_GLASS_BOUNDS.centerY - CABIN_MIRROR_GLASS_BOUNDS.height * 0.5;
  const glassTop = CABIN_MIRROR_GLASS_BOUNDS.centerY + CABIN_MIRROR_GLASS_BOUNDS.height * 0.5;

  // Projected avatar hat width & full height fit inside mirror glass bounds and screen NDC during inspection
  const totalInspectDist = MIRROR_INSPECT_CAM_DIST + MIRROR_INSPECT_AVATAR_DIST;
  const ratio = MIRROR_INSPECT_CAM_DIST / totalInspectDist;
  const projectedHatHalfW = PROTAGONIST_CAP_RADIUS * ratio;
  const projectedFeetY = MIRROR_INSPECT_EYE_HEIGHT + (0 - MIRROR_INSPECT_EYE_HEIGHT) * ratio;
  const projectedTopY =
    MIRROR_INSPECT_EYE_HEIGHT + (PROTAGONIST_HEIGHT - MIRROR_INSPECT_EYE_HEIGHT) * ratio;
  assert.ok(
    projectedHatHalfW < CABIN_MIRROR_GLASS_BOUNDS.width * 0.5 - 0.03,
    `Projected hat half-width (${projectedHatHalfW.toFixed(3)}) must fit comfortably inside glass half-width (${(CABIN_MIRROR_GLASS_BOUNDS.width * 0.5).toFixed(3)})`
  );
  assert.ok(projectedFeetY > glassBot + 0.05, 'Projected feet sit cleanly inside mirror glass');
  assert.ok(projectedTopY < glassTop - 0.05, 'Projected mushroom hat peak sits cleanly inside mirror glass');
  assert.ok(MIRROR_INSPECT_LOOK_Y > glassBot && MIRROR_INSPECT_LOOK_Y < glassTop, 'Inspection look target sits inside glass');
  const halfViewH = totalInspectDist * Math.tan(THREE.MathUtils.degToRad(MIRROR_INSPECT_FOV * 0.5));
  const ndcFeet = (0 - MIRROR_INSPECT_EYE_HEIGHT) / halfViewH;
  const ndcTop = (PROTAGONIST_HEIGHT - MIRROR_INSPECT_EYE_HEIGHT) / halfViewH;
  assert.ok(
    ndcFeet > -0.85 && ndcTop < 0.85,
    `Mirror inspect zoom frames feet-to-hat-tip cleanly (ndc=[${ndcFeet.toFixed(2)}, ${ndcTop.toFixed(2)}])`
  );

  // Natural first-person walk-up (avatar distance === camera distance) also frames feet-to-hat peak & hat width
  assert.ok(PLAYER_EYE_HEIGHT * 0.5 > glassBot + 0.05, 'Walk-up reflected feet fit inside mirror glass');
  assert.ok((PLAYER_EYE_HEIGHT + PROTAGONIST_HEIGHT) * 0.5 < glassTop - 0.05, 'Walk-up reflected hat peak fits inside mirror glass');
  assert.ok(PROTAGONIST_CAP_RADIUS * 0.5 < CABIN_MIRROR_GLASS_BOUNDS.width * 0.5 - 0.02, 'Walk-up reflected hat width fits inside mirror glass');

  // Planar reflection virtual camera reflects symmetrically in front of mirror and culls when behind
  const ws = createMirrorReflectionWorkspace();
  const mirrorPlane = new THREE.Object3D();
  mirrorPlane.position.set(
    CABIN_MIRROR_LOCAL.x,
    CABIN_MIRROR_LOCAL.y + CABIN_MIRROR_GLASS_BOUNDS.centerY,
    CABIN_MIRROR_LOCAL.z
  );
  mirrorPlane.rotation.y = CABIN_MIRROR_LOCAL.rotY;
  mirrorPlane.updateMatrixWorld(true);

  const cam = new THREE.PerspectiveCamera(MIRROR_INSPECT_FOV, 16 / 9, 0.05, 65);
  cam.position.set(CABIN_MIRROR_LOCAL.x, CABIN_MIRROR_LOCAL.y + MIRROR_INSPECT_EYE_HEIGHT, CABIN_MIRROR_LOCAL.z - MIRROR_INSPECT_CAM_DIST);
  cam.lookAt(CABIN_MIRROR_LOCAL.x, CABIN_MIRROR_LOCAL.y + MIRROR_INSPECT_EYE_HEIGHT, CABIN_MIRROR_LOCAL.z);
  cam.updateMatrixWorld(true);
  assert.equal(updateMirrorReflectionCamera(ws, mirrorPlane, cam), true);
  assert.equal(ws.virtualCamera.fov, MIRROR_INSPECT_FOV, 'Virtual camera mirrors zoomed inspection FOV');
  assert.ok(
    Math.abs(ws.virtualCamera.position.z - (CABIN_MIRROR_LOCAL.z + MIRROR_INSPECT_CAM_DIST)) < 1e-3,
    'Virtual camera reflects symmetrically behind the mirror plane'
  );
  assert.ok(
    Math.abs(ws.virtualCamera.position.y - (CABIN_MIRROR_LOCAL.y + MIRROR_INSPECT_EYE_HEIGHT)) < 1e-3,
    'Virtual camera preserves exact eye height'
  );

  cam.position.set(CABIN_MIRROR_LOCAL.x, CABIN_MIRROR_LOCAL.y + PLAYER_EYE_HEIGHT, CABIN_MIRROR_LOCAL.z + 1.2);
  cam.updateMatrixWorld(true);
  assert.equal(updateMirrorReflectionCamera(ws, mirrorPlane, cam), false, 'Viewer behind mirror skips reflection render');
});

test('cabin mirror interaction, reflection pass, minimal overlay, and disposal are wired cleanly', () => {
  const root = process.cwd();
  const engineSrc = fs.readFileSync(path.join(root, 'src/game/engine.ts'), 'utf8');
  const ps1Src = fs.readFileSync(path.join(root, 'src/game/ps1Materials.ts'), 'utf8');
  const hudSrc = fs.readFileSync(path.join(root, 'src/components/GameHud.tsx'), 'utf8');
  const touchSrc = fs.readFileSync(path.join(root, 'src/components/TouchControls.tsx'), 'utf8');
  const appSrc = fs.readFileSync(path.join(root, 'src/App.tsx'), 'utf8');

  assert.ok(engineSrc.includes("case 'cabin_mirror':"), 'handleInteract handles cabin_mirror');
  assert.ok(engineSrc.includes('this.renderMirrorReflectionPass();'), 'loop renders mirror reflection pass');
  assert.ok(engineSrc.includes('this.syncPs1LightUniforms(this.mirrorWorkspace.virtualCamera, true)'), 'mirror pass syncs view-space PS1 lights for virtual camera');
  assert.ok(engineSrc.includes('MIRROR_INSPECT_FOV'), 'engine interpolates camera FOV during mirror inspection');
  assert.ok(ps1Src.includes('aFacetCenter'), 'PS1 shader supports uniform per-facet centroid lighting');
  assert.ok(engineSrc.includes('mirrorFocusActive: this.mirrorFocusPhase !== \'idle\''), 'emitHud emits mirrorFocusActive');
  assert.ok(engineSrc.includes('this.mirrorRT.dispose();'), 'dispose releases mirrorRT');
  assert.ok(engineSrc.includes('this.protagonist.dispose();'), 'dispose releases protagonist resources');
  assert.ok(engineSrc.includes('this.cabinFloorCamLift'), 'engine aligns camera height to raised cabin wooden floor');
  assert.ok(engineSrc.includes('Math.max(this.body.y, cabinFloorY)'), 'live mirror reflection seats protagonist feet on raised cabin floor');
  assert.ok(hudSrc.includes('if (hud.mirrorFocusActive)'), 'GameHud hides clutter during mirror inspection');
  assert.ok(touchSrc.includes('Boolean(hud.mirrorFocusActive)'), 'TouchControls hides during mirror inspection');
  assert.ok(appSrc.includes('data-mirror-inspect-bar="true"'), 'App renders minimal mirror inspect hint bar');
  assert.ok(engineSrc.includes('triggerMirrorJumpPreview'), 'engine supports mirror jump preview');
  assert.ok(engineSrc.includes('protagonistLandingImpact'), 'engine tracks soft landing impact cushion');
  assert.ok(engineSrc.includes('verticalVelocity: this.body.isMounted ? 0 : this.body.vy'), 'live mirror reflection passes protagonist verticalVelocity');
});

test('protagonist jump phases, crouch squat, sneaky walk, and hat/pendant/coat clearances match reference kinematics', () => {
  const model = buildProtagonistModel();
  try {
    const idle = evaluateProtagonistPose({
      elapsed: 0.2,
      walkDistance: 0,
      horizontalSpeed: 0,
      sprinting: false,
      crouching: false,
      grounded: true,
    });

    // 1. JUMP: Preparação -> Subida -> Ápice -> Queda -> Landing cushion
    const prep = evaluateProtagonistPose({
      elapsed: 0.2,
      walkDistance: 0,
      horizontalSpeed: 0,
      sprinting: false,
      crouching: false,
      grounded: true,
      jumpAnticipation: 1,
    });
    assert.ok(prep.bodyOffsetY < idle.bodyOffsetY, 'Jump prep lowers torso');
    assert.ok(prep.torsoPitch < -0.15, 'Jump prep pitches torso forward');
    assert.ok(prep.legLRotX > 0.45 && prep.kneeLRotX < -0.9, 'Jump prep bends knees');
    assert.ok(prep.armLRotX < -0.5, 'Jump prep sweeps arms back and down');

    const subida = evaluateProtagonistPose({
      elapsed: 0.2,
      walkDistance: 0,
      horizontalSpeed: 0,
      sprinting: false,
      crouching: false,
      grounded: false,
      verticalVelocity: 5.5,
      jumpAnticipation: 0,
    });
    assert.ok(subida.armSpreadZ > 1.5, 'Ascent raises arms high and outward');
    assert.ok(subida.elbowSpreadZ > 0.4, 'Ascent bends forearms upward at elbows');
    assert.ok(Math.abs(subida.kneeLRotX) < 0.35 && subida.ankleLRotX < -0.1, 'Ascent extends legs and points toes downward');

    const apexLeft = evaluateProtagonistPose({
      elapsed: 0.2,
      walkDistance: 0,
      horizontalSpeed: 0,
      sprinting: false,
      crouching: false,
      grounded: false,
      verticalVelocity: 0.2,
      airborneLegParity: 1,
    });
    assert.ok(apexLeft.armSpreadZ > 1.1 && apexLeft.armSpreadZ < subida.armSpreadZ, 'Apex spreads arms wide for mid-air balance');
    assert.ok(apexLeft.kneeLRotX < apexLeft.kneeRRotX - 0.5, 'Apex tucks one knee asymmetrically while other hangs lower');

    const queda = evaluateProtagonistPose({
      elapsed: 0.2,
      walkDistance: 0,
      horizontalSpeed: 0,
      sprinting: false,
      crouching: false,
      grounded: false,
      verticalVelocity: -5.5,
    });
    assert.ok(queda.armSpreadZ < apexLeft.armSpreadZ - 0.4, 'Fall pulls arms closer to sides/front');
    assert.ok(queda.kneeLRotX < -0.3 && queda.legLRotX > 0.1, 'Fall prepares legs for touchdown');

    const landing = evaluateProtagonistPose({
      elapsed: 0.2,
      walkDistance: 0,
      horizontalSpeed: 0,
      sprinting: false,
      crouching: false,
      grounded: true,
      landingImpact: 1,
    });
    assert.ok(landing.bodyOffsetY < -0.02 && landing.kneeLRotX < -0.5, 'Landing impact applies soft knee/body cushion');

    // 2. CROUCH & SNEAKY WALK: hip turnout, arms near knees, reduced stride
    const crouchStill = evaluateProtagonistPose({
      elapsed: 0.3,
      walkDistance: 0,
      horizontalSpeed: 0,
      sprinting: false,
      crouching: true,
      grounded: true,
    });
    assert.ok(crouchStill.torsoPitch < -0.25, 'Crouch leans torso forward');
    assert.ok(crouchStill.legTurnoutY > 0.2, 'Crouch splays hips/knees slightly outward');
    assert.ok(crouchStill.armLRotX > 0.3 && crouchStill.elbowSpreadZ < -0.1, 'Crouch brings arms/hands forward & inward near knees');

    const crouchWalk = evaluateProtagonistPose({
      elapsed: 0.3,
      walkDistance: 0.6,
      horizontalSpeed: 2.35,
      sprinting: false,
      crouching: true,
      grounded: true,
    });
    const normalWalk = evaluateProtagonistPose({
      elapsed: 0.3,
      walkDistance: 0.6,
      horizontalSpeed: 4.2,
      sprinting: false,
      crouching: false,
      grounded: true,
    });
    assert.ok(
      Math.abs(crouchWalk.legLRotX - crouchWalk.legRRotX) > 0.08 &&
        Math.abs(crouchWalk.legLRotX - crouchWalk.legRRotX) <
          Math.abs(normalWalk.legLRotX - normalWalk.legRRotX) * 0.65,
      'Sneaky crouched walk uses shorter discrete steps than upright walking'
    );

    // 3. Real 3D bounding-box & ellipsoid clearances across jump, crouch, and coats (zero hat/eye/coat clipping)
    const headMesh = model.group.getObjectByName('protagonist_head_mesh') as THREE.Mesh;
    const capGills = model.capGroup.getObjectByName('protagonist_cap_gills') as THREE.Mesh;
    const capDome = model.capGroup.getObjectByName('protagonist_cap_dome') as THREE.Mesh;
    const rcShell = model.raincoatGroup.getObjectByName('protagonist_raincoat_shell') as THREE.Mesh;
    const mcShell = model.mushroomCoatGroup.getObjectByName('protagonist_mushroom_coat_shell') as THREE.Mesh;
    const footL = model.kneeLPivot.getObjectByName('protagonist_foot_l') as THREE.Mesh;
    const headCenterWorld = new THREE.Vector3();
    const headInvMat = new THREE.Matrix4();
    const tmpVert = new THREE.Vector3();
    const testPoses: Array<[string, Parameters<typeof model.updatePose>[0]]> = [
      ['prep', { elapsed: 0.2, walkDistance: 0, horizontalSpeed: 0, sprinting: false, crouching: false, grounded: true, jumpAnticipation: 1 }],
      ['subida', { elapsed: 0.2, walkDistance: 0, horizontalSpeed: 0, sprinting: false, crouching: false, grounded: false, verticalVelocity: 5.8 }],
      ['apex', { elapsed: 0.2, walkDistance: 0, horizontalSpeed: 0, sprinting: false, crouching: false, grounded: false, verticalVelocity: 0.1, airborneLegParity: 1 }],
      ['queda', { elapsed: 0.2, walkDistance: 0, horizontalSpeed: 0, sprinting: false, crouching: false, grounded: false, verticalVelocity: -5.8 }],
      ['landing', { elapsed: 0.2, walkDistance: 0, horizontalSpeed: 0, sprinting: false, crouching: false, grounded: true, landingImpact: 1 }],
      ['crouch_sneak', { elapsed: 0.3, walkDistance: 0.7, horizontalSpeed: 2.35, sprinting: false, crouching: true, grounded: true }],
    ];
    for (const coatMode of ['bare', 'raincoat', 'mushroom'] as const) {
      model.syncEquipment(coatMode === 'raincoat', coatMode === 'mushroom');
      for (const [label, poseInput] of testPoses) {
        model.updatePose(poseInput);
        model.group.updateMatrixWorld(true);
        const armLBox = new THREE.Box3().setFromObject(model.armLPivot);
        const armRBox = new THREE.Box3().setFromObject(model.armRPivot);
        const capBox = new THREE.Box3().setFromObject(capDome);
        const gillBox = new THREE.Box3().setFromObject(capGills);
        headMesh.getWorldPosition(headCenterWorld);
        headInvMat.copy(headMesh.matrixWorld).invert();
        for (const armPivot of [model.armLPivot, model.armRPivot]) {
          armPivot.traverse((obj) => {
            if (!(obj instanceof THREE.Mesh) || !obj.visible) return;
            const pos = obj.geometry.attributes.position;
            for (let vi = 0; vi < pos.count; vi += 3) {
              tmpVert.fromBufferAttribute(pos, vi).applyMatrix4(obj.matrixWorld).applyMatrix4(headInvMat);
              const ellipsoidD = Math.hypot(
                tmpVert.x / PROTAGONIST_HEAD_RADII.x,
                tmpVert.y / PROTAGONIST_HEAD_RADII.y,
                tmpVert.z / PROTAGONIST_HEAD_RADII.z
              );
              assert.ok(
                ellipsoidD > 0.98,
                `${coatMode}/${label}: ${obj.name || 'arm'} clears head ellipsoid (d=${ellipsoidD.toFixed(3)})`
              );
            }
          });
        }
        assert.ok(
          !armLBox.intersectsBox(capBox) &&
            !armRBox.intersectsBox(capBox) &&
            !armLBox.intersectsBox(gillBox) &&
            !armRBox.intersectsBox(gillBox),
          `${coatMode}/${label}: raised/crouched arms stay clear of wizard hat dome & gills`
        );
        if (poseInput.grounded) {
          const footBox = new THREE.Box3().setFromObject(footL);
          assert.ok(
            footBox.min.y > -0.04 && footBox.min.y < 0.06,
            `${coatMode}/${label}: grounded feet stay near floor level (minY=${footBox.min.y.toFixed(4)})`
          );
          if (coatMode !== 'bare') {
            const activeShell = coatMode === 'raincoat' ? rcShell : mcShell;
            const hemBox = new THREE.Box3().setFromObject(activeShell);
            assert.ok(
              hemBox.min.y > 0.02,
              `${coatMode}/${label}: coat hem stays clear of floor (minY=${hemBox.min.y.toFixed(4)})`
            );
          }
        }
        // Yellow eyes stay unobstructed above/clear of pendants in every jump & crouch pose
        const eyeBoxL = new THREE.Box3().setFromObject(model.eyeL);
        const eyeBoxR = new THREE.Box3().setFromObject(model.eyeR);
        const pendBox = new THREE.Box3();
        for (const p of model.pendants) {
          pendBox.setFromObject(p.pivot);
          assert.ok(
            !pendBox.intersectsBox(eyeBoxL) && !pendBox.intersectsBox(eyeBoxR),
            `${coatMode}/${label}: pendant ${p.pivot.name} does not intersect eyes`
          );
        }
      }
    }
  } finally {
    model.dispose();
  }
});

test('4-season cycle loops continuously every 10 days with smooth cross-day transitions and localized labels', () => {
  assert.equal(DAYS_PER_SEASON, 10);
  assert.deepEqual([...SEASON_ORDER], ['spring', 'summer', 'autumn', 'winter']);

  assert.equal(getSeasonForDay(1), 'spring');
  assert.equal(getSeasonForDay(10), 'spring');
  assert.equal(getSeasonForDay(11), 'summer');
  assert.equal(getSeasonForDay(20), 'summer');
  assert.equal(getSeasonForDay(21), 'autumn');
  assert.equal(getSeasonForDay(30), 'autumn');
  assert.equal(getSeasonForDay(31), 'winter');
  assert.equal(getSeasonForDay(40), 'winter');
  assert.equal(getSeasonForDay(41), 'spring');

  assert.equal(getNextSeason('spring'), 'summer');
  assert.equal(getNextSeason('winter'), 'spring');

  assert.equal(getSeasonLabel('spring', 'pt-BR'), 'Primavera');
  assert.equal(getSeasonLabel('summer', 'pt-BR'), 'Verão');
  assert.equal(getSeasonLabel('autumn', 'pt-BR'), 'Outono');
  assert.equal(getSeasonLabel('winter', 'pt-BR'), 'Inverno');
  assert.equal(getSeasonLabel('winter', 'en'), 'Winter');

  // Day 1 starts in pure Primavera
  const day1 = evaluateSeasonState(1, 13.5);
  assert.equal(day1.season, 'spring');
  assert.equal(day1.dayInSeason, 1);
  assert.equal(day1.weights.spring, 1);
  assert.equal(day1.snowCoverage, 0);

  // Smooth transition between Day 30 evening (Autumn -> Winter) and Day 31 morning (Winter)
  const day30Late = evaluateSeasonState(30, 22.0);
  assert.equal(day30Late.season, 'autumn');
  assert.ok(day30Late.weights.autumn > 0 && day30Late.weights.winter > 0);
  assert.ok(Math.abs(day30Late.weights.autumn + day30Late.weights.winter - 1) < 1e-3);

  const day31Morning = evaluateSeasonState(31, 6.0);
  assert.equal(day31Morning.season, 'winter');
  assert.ok(day31Morning.weights.winter > 0.5 && day31Morning.weights.autumn > 0);

  const day33MidWinter = evaluateSeasonState(33, 14.0);
  assert.equal(day33MidWinter.season, 'winter');
  assert.equal(day33MidWinter.weights.winter, 1);
  assert.equal(day33MidWinter.snowCoverage, 1);

  const blended = getBlendedSeasonClimateProfile(day31Morning);
  assert.ok(blended.baseMidTempC < getSeasonClimateProfile('autumn').baseMidTempC);
  assert.ok(blended.baseMidTempC > getSeasonClimateProfile('winter').baseMidTempC);
});

test('seasonal weather director enforces rainy spring, dry summer, snow-only winter, and mushroom-coat winter protection', () => {
  const springProfile = getSeasonClimateProfile('spring');
  const summerProfile = getSeasonClimateProfile('summer');
  const winterProfile = getSeasonClimateProfile('winter');

  assert.ok(springProfile.dayRainProb > summerProfile.dayRainProb * 3);
  assert.ok(springProfile.nightRainProb > summerProfile.nightRainProb * 2);
  assert.equal(winterProfile.dayRainProb, 0);
  assert.equal(winterProfile.nightRainProb, 0);
  assert.ok(winterProfile.daySnowProb > 0 && winterProfile.nightSnowProb > 0);

  // Winter weather director never triggers rain or lightning and generates snow
  const winterState = createInitialWeatherState();
  winterState.phaseTimer = 0.01;
  let sawSnow = false;
  let rngTick = 0;
  const lowRollRng = () => {
    rngTick++;
    return rngTick % 2 === 1 ? 0.05 : 0.65;
  };
  for (let i = 0; i < 40; i++) {
    winterState.phaseTimer = 0.01;
    const res = stepWeatherDirector(
      winterState,
      { isNight: i % 2 === 1, isMounted: false, season: 'winter' },
      0.5,
      lowRollRng
    );
    assert.equal(res.lightningEvents.length, 0, 'Winter must never generate lightning strikes');
    assert.notEqual(winterState.targetKind, 'light_rain');
    assert.notEqual(winterState.targetKind, 'heavy_rain');
    if (winterState.targetKind === 'light_snow' || winterState.targetKind === 'heavy_snow') {
      sawSnow = true;
    }
  }
  assert.ok(sawSnow, 'Winter must produce light_snow / heavy_snow phases');
  assert.equal(rollSnowWeatherKind(() => 0.1, 0.34), 'heavy_snow');
  assert.equal(rollSnowWeatherKind(() => 0.8, 0.34), 'light_snow');
  assert.ok(getTargetSnowIntensity('heavy_snow') > getTargetSnowIntensity('light_snow'));
  assert.equal(getTargetSnowIntensity('clear'), 0);

  // Winter snow keeps player dry and suppresses raincoat warnings
  const winterExposure = computeRainExposureModifiers(0.9, false, false, 'winter');
  assert.equal(winterExposure.isRainingOutdoors, false);
  assert.equal(winterExposure.isExposed, false);
  assert.equal(winterExposure.soakedIntensity, 0);

  const winterReminder = computeRaincoatReminderMessage({
    rainIntensity: 0.9,
    inCabin: false,
    wearingRaincoat: false,
    hasRaincoat: false,
    isTouchControl: false,
    cooldownRemaining: 0,
    season: 'winter',
  });
  assert.equal(winterReminder.message, null);

  // Winter outdoor freeze builds cold unless wearing Mushroom Coat (raincoat alone does not insulate)
  const coldRaincoatOnly = createInitialColdExposureState();
  stepRainColdExposure(
    coldRaincoatOnly,
    {
      rainIntensity: 0,
      snowIntensity: 0.8,
      season: 'winter',
      isInsideCabin: false,
      wearingRaincoat: true,
      wearingMushroomCoat: false,
      isNight: true,
    },
    0.25
  );
  assert.ok(coldRaincoatOnly.exposure > 0, 'Winter cold penetrates outdoors even with yellow raincoat');

  const warmMushroomCoat = createInitialColdExposureState();
  warmMushroomCoat.exposure = 20;
  stepRainColdExposure(
    warmMushroomCoat,
    {
      rainIntensity: 0,
      snowIntensity: 1.0,
      season: 'winter',
      isInsideCabin: false,
      wearingRaincoat: false,
      wearingMushroomCoat: true,
      isNight: true,
    },
    0.25
  );
  assert.ok(warmMushroomCoat.exposure < 20, 'Mushroom Coat shields and warms player in Winter snow');

  // HUD temperature & labels for Winter snow / blizzard & Summer warmth
  const blizzardHudPt = computeHudWeatherTemperature(
    {
      hourFloat: 23.0,
      weatherState: 'heavy_snow',
      rainIntensity: 0,
      snowIntensity: 0.95,
      season: 'winter',
      inCrossroadsFog: false,
      inCabin: false,
      cabinHearthLit: true,
      nearCampfire: false,
      coldImmunityTimer: 0,
      wearingMushroomCoat: false,
      wearingRaincoat: false,
    },
    'pt-BR'
  );
  assert.equal(blizzardHudPt.weatherLabel, 'Nevasca');
  assert.equal(blizzardHudPt.tone, 'cold');
  assert.ok(blizzardHudPt.temperatureC < 0);

  const snowHudEn = computeHudWeatherTemperature(
    {
      hourFloat: 13.5,
      weatherState: 'light_snow',
      rainIntensity: 0,
      snowIntensity: 0.45,
      season: 'winter',
      inCrossroadsFog: false,
      inCabin: false,
      cabinHearthLit: true,
      nearCampfire: false,
      coldImmunityTimer: 0,
      wearingMushroomCoat: false,
      wearingRaincoat: false,
    },
    'en'
  );
  assert.equal(snowHudEn.weatherLabel, 'Snow');

  const summerDay = computeHudWeatherTemperature(
    {
      hourFloat: 14.0,
      weatherState: 'clear',
      rainIntensity: 0,
      snowIntensity: 0,
      season: 'summer',
      inCrossroadsFog: false,
      inCabin: false,
      cabinHearthLit: false,
      nearCampfire: false,
      coldImmunityTimer: 0,
      wearingMushroomCoat: false,
      wearingRaincoat: false,
    },
    'pt-BR'
  );
  assert.equal(summerDay.weatherLabel, 'Limpo');
  assert.ok(summerDay.temperatureC >= 28);

  // Seasonal atmosphere modulation
  const summerAtmo = computeAtmosphere(14.0, 'summer');
  const winterAtmo = computeAtmosphere(14.0, 'winter');
  assert.ok(summerAtmo.sunIntensity > winterAtmo.sunIntensity);
});

test('seasonal fauna behavior hides frogs/insects in winter and preserves HUD seasonal display', () => {
  const springFrog = evaluateSeasonalFaunaBehavior('frog', 'spring', 14.0, 0.2);
  assert.equal(springFrog.visible, true);
  assert.equal(springFrog.sheltered, false);
  assert.ok(springFrog.vocalMult > 1.0);

  const autumnFrog = evaluateSeasonalFaunaBehavior('frog', 'autumn', 14.0, 0.2);
  assert.equal(autumnFrog.visible, true);
  assert.equal(autumnFrog.shelterMode, 'water_edge');
  assert.ok(autumnFrog.roamMult < springFrog.roamMult);

  const winterFrog = evaluateSeasonalFaunaBehavior('frog', 'winter', 14.0, 0.2);
  assert.equal(winterFrog.visible, false);
  assert.equal(winterFrog.sheltered, true);
  assert.equal(winterFrog.shelterMode, 'hibernating');
  assert.equal(winterFrog.vocalMult, 0);

  for (const insectOrBat of ['dayButterflies', 'fireflies', 'beetle', 'bat'] as const) {
    assert.equal(evaluateSeasonalFaunaBehavior(insectOrBat, 'winter', 22.0, 0.5).visible, false);
    assert.equal(evaluateSeasonalFaunaBehavior(insectOrBat, 'spring', 22.0, 0.5).visible, true);
  }

  // Owls stay active year-round
  assert.equal(evaluateSeasonalFaunaBehavior('owl', 'winter', 23.0, 0.5).visible, true);

  // Mammals shrink roaming & shelter deterministically in winter
  let hiddenSquirrels = 0;
  for (let i = 0; i < 12; i++) {
    const sq = evaluateSeasonalFaunaBehavior('squirrel', 'winter', 22.0, i * 0.73);
    if (!sq.visible && sq.sheltered) hiddenSquirrels++;
  }
  assert.ok(hiddenSquirrels > 0 && hiddenSquirrels < 12);

  // HUD Block 1 shows season alongside day & clock while preserving 3-block top-left order
  const hudPath = fileURLToPath(new URL('../components/GameHud.tsx', import.meta.url));
  const hudSrc = fs.readFileSync(hudPath, 'utf8');
  const dayIdx = hudSrc.indexOf('{/* 1. Horário e Dia */}');
  const weatherIdx = hudSrc.indexOf('{/* 2. Clima e Temperatura */}');
  const seasonLabelIdx = hudSrc.indexOf('getSeasonLabel(hud.season, lang)');
  assert.ok(dayIdx > 0 && seasonLabelIdx > dayIdx && weatherIdx > seasonLabelIdx);
});

test('stylized PS1 villagers feature articulated limbs, distinct town outfits, blinking/look-at faces, and grounded soles', () => {
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const mockMatSet = {
    makeMat: (params: THREE.MeshLambertMaterialParameters) => {
      const m = new THREE.MeshLambertMaterial(params);
      mats.push(m);
      return m;
    },
  } as unknown as Ps1MaterialSet;
  const trackGeo = <T extends THREE.BufferGeometry>(g: T) => {
    geos.push(g);
    return g;
  };

  try {
    const pool = createVillagerAssetPool(mockMatSet, trackGeo, textures);
    const profiles = [
      createVillagerAppearanceProfile({ seedKey: 'res_elara', townId: 'mushroom_skylight', role: 'recipient', variantIndex: 0 }),
      createVillagerAppearanceProfile({ seedKey: 'res_milo', townId: 'mushroom_skylight', role: 'recipient', variantIndex: 1 }),
      createVillagerAppearanceProfile({ seedKey: 'res_bolota', townId: 'mushroom_skylight', role: 'shopkeeper', variantIndex: 0 }),
      createVillagerAppearanceProfile({ seedKey: 'res_orin', townId: 'mirror_bridge', role: 'recipient', variantIndex: 0 }),
      createVillagerAppearanceProfile({ seedKey: 'res_selene', townId: 'mirror_bridge', role: 'recipient', variantIndex: 1 }),
      createVillagerAppearanceProfile({ seedKey: 'res_nori', townId: 'willow_root', role: 'recipient', variantIndex: 0 }),
      createVillagerAppearanceProfile({ seedKey: 'townsfolk_willow_root_9', townId: 'willow_root', role: 'townsfolk', variantIndex: 8 }),
    ];

    const distinctTunics = new Set(profiles.map((p) => p.tunicHex));
    const distinctHats = new Set(profiles.map((p) => p.hatStyle));
    const distinctGarments = new Set(profiles.map((p) => p.garmentStyle));
    assert.ok(distinctTunics.size >= 4, 'Villagers use varied cozy-dark tunic colors');
    assert.ok(distinctHats.size >= 3, 'Villagers vary headgear silhouettes across towns and roles');
    assert.ok(distinctGarments.size >= 3, 'Villagers vary folk garments (apron, shawl, cape, vest)');

    // Clarabóia residents carry subtle spore brooches
    assert.equal(profiles[0].hasSporeBrooch, true);
    assert.equal(profiles[1].hasSporeBrooch, true);

    const rig = buildVillagerModel(pool, profiles[0], 0.25);
    assert.ok(rig.headPivot && rig.torsoGroup && rig.armLPivot && rig.armRPivot && rig.legLPivot && rig.legRPivot);

    // Grounded boot soles at y = 0
    rig.group.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(rig.group);
    assert.ok(box.min.y > -0.015 && box.min.y < 0.015, `Feet rest cleanly on floor (minY=${box.min.y})`);
    assert.ok(box.max.y > 1.35 && box.max.y < 1.85, `Villager height matches stylized world scale (maxY=${box.max.y})`);

    // Walking animates legs/arms in opposition and never sinks below y = 0
    updateVillagerRigPose(rig, {
      dt: 0.05,
      elapsed: 0.22,
      phase: 0,
      moving: true,
      speed: 1.55,
      npcX: 0,
      npcZ: 0,
      npcYaw: 0,
    });
    assert.ok(rig.bodyRoot.position.y >= 0, 'Walk stride lifts without sinking below ground');
    assert.ok(Math.abs(rig.legLPivot.rotation.x + rig.legRPivot.rotation.x) < 0.02);
    assert.ok(Math.abs(rig.armLPivot.rotation.x - rig.armRPivot.rotation.x) > 0.1);

    // Idle look-at tracks nearby player in front (+Z) and blinking squashes eyes cleanly
    const blinkCycle = 3.6 + rig.blinkSeed * 2.1;
    const blinkElapsed = ((blinkCycle - ((rig.blinkSeed * 11.3) % blinkCycle)) % blinkCycle) + 0.07;
    for (let i = 0; i < 15; i++) {
      updateVillagerRigPose(rig, {
        dt: 0.05,
        elapsed: blinkElapsed,
        phase: 0.25,
        moving: false,
        npcX: 0,
        npcZ: 0,
        npcYaw: 0,
        playerX: 2.0,
        playerZ: 4.0,
      });
    }
    assert.ok(rig.headPivot.rotation.y > 0.15, 'Idle head turns smoothly toward nearby player');
    assert.ok(rig.eyeLPivot.scale.y < 0.5 && rig.eyeRPivot.scale.y < 0.5, 'Eyes blink smoothly');
  } finally {
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  }
});

test('Environmental storytelling: hat purple gem has subtle constant day glow and intensifies at night or in dense fog', () => {
  const clearDay = computeHatGemGlowProfile({
    nightFactor: 0,
    fogFactor: 0,
    inDenseMist: false,
    elapsed: 1.2,
  });
  const denseFogDay = computeHatGemGlowProfile({
    nightFactor: 0,
    fogFactor: 0.85,
    inDenseMist: true,
    elapsed: 1.2,
  });
  const clearNight = computeHatGemGlowProfile({
    nightFactor: 1,
    fogFactor: 0.4,
    inDenseMist: false,
    elapsed: 1.2,
  });

  assert.ok(clearDay.emissiveIntensity >= 0.65 && clearDay.emissiveIntensity <= 0.95);
  assert.ok(clearDay.haloOpacity > 0.12 && clearDay.haloOpacity < 0.35);
  assert.ok(denseFogDay.emissiveIntensity > clearDay.emissiveIntensity * 2.0);
  assert.ok(denseFogDay.haloOpacity > clearDay.haloOpacity * 2.0);
  assert.ok(clearNight.emissiveIntensity > clearDay.emissiveIntensity * 2.0);
  assert.ok(clearNight.haloScale > clearDay.haloScale);
});

test('Environmental storytelling: Three-Keys Clearing sits off-road with dark shallow basin, carved central island, and tree exclusion', () => {
  assert.ok(distanceToAnyRoad(THREE_KEYS_CLEARING.x, THREE_KEYS_CLEARING.z) > 20);
  assert.equal(isPointInThreeKeysClearing(THREE_KEYS_CLEARING.x, THREE_KEYS_CLEARING.z), true);
  assert.equal(isPointInThreeKeysWater(THREE_KEYS_CLEARING.x + 5.0, THREE_KEYS_CLEARING.z), true);
  assert.equal(isPointInThreeKeysWater(THREE_KEYS_CLEARING.x, THREE_KEYS_CLEARING.z), false);
  assert.equal(isPointInThreeKeysMist(THREE_KEYS_CLEARING.x + 12.0, THREE_KEYS_CLEARING.z), true);

  const islandY = groundHeightAt(THREE_KEYS_CLEARING.x, THREE_KEYS_CLEARING.z);
  const waterBedY = groundHeightAt(THREE_KEYS_CLEARING.x + 5.0, THREE_KEYS_CLEARING.z);
  assert.ok(islandY > THREE_KEYS_CLEARING.waterLevel, 'Central altar island rises above water surface');
  assert.ok(waterBedY < THREE_KEYS_CLEARING.waterLevel, 'Water basin lies below water level');
  assert.ok(
    Math.abs(
      sampleThreeKeysClearingTerrainY(THREE_KEYS_CLEARING.x + 40, THREE_KEYS_CLEARING.z + 40, 2.5) - 2.5
    ) < 1e-6
  );

  const forest = generateFullMapForestLayout();
  for (const pine of forest.treeCoords) {
    const dClearing = Math.hypot(pine.x - THREE_KEYS_CLEARING.x, pine.z - THREE_KEYS_CLEARING.z);
    assert.ok(dClearing > THREE_KEYS_CLEARING.plateauInnerRadius, 'No pine trees inside Three-Keys Clearing');
  }
  for (const twisted of forest.twistedCoords) {
    const dClearing = Math.hypot(twisted.x - THREE_KEYS_CLEARING.x, twisted.z - THREE_KEYS_CLEARING.z);
    assert.ok(dClearing > THREE_KEYS_CLEARING.plateauInnerRadius, 'No twisted trees inside Three-Keys Clearing');
  }
});

test('Environmental storytelling: town landmarks include safe static colliders, high willow root street clearance, and side lakes', () => {
  const colliders = createStaticColliders();
  const altarCollider = colliders.find(
    (c) =>
      c.minX <= THREE_KEYS_CLEARING.x &&
      c.maxX >= THREE_KEYS_CLEARING.x &&
      c.minZ <= THREE_KEYS_CLEARING.z &&
      c.maxZ >= THREE_KEYS_CLEARING.z
  );
  assert.ok(altarCollider, 'Three-Keys Clearing central altar has a static collider');

  const amanitaCenterX = TOWN_CENTER_BY_ID.mushroom_skylight.x + AMANITA_WORKSHOP_LOCAL.centerX;
  const amanitaCenterZ = TOWN_CENTER_BY_ID.mushroom_skylight.z + AMANITA_WORKSHOP_LOCAL.centerZ;
  const amanitaCauldron = colliders.find(
    (c) => amanitaCenterX - 1.6 >= c.minX && amanitaCenterX - 1.6 <= c.maxX && amanitaCenterZ + 0.3 >= c.minZ && amanitaCenterZ + 0.3 <= c.maxZ
  );
  assert.ok(amanitaCauldron, 'Mestra Amanita workshop cauldron has a static collider');

  const hallCenterX = TOWN_CENTER_BY_ID.mirror_bridge.x + MIRROR_MEETING_HALL_LOCAL.centerX;
  const hallCenterZ = TOWN_CENTER_BY_ID.mirror_bridge.z + MIRROR_MEETING_HALL_LOCAL.centerZ;
  const councilTable = colliders.find(
    (c) => hallCenterX >= c.minX && hallCenterX <= c.maxX && hallCenterZ >= c.minZ && hallCenterZ <= c.maxZ
  );
  assert.ok(councilTable, 'Mirror Bridge council meeting table has a static collider');

  assert.equal(MIRROR_BRIDGE_SIDE_LAKES.length, 4);
  for (const arch of WILLOW_ROOT_OVERPASS_ARCHES) {
    assert.ok(arch.peakY >= 4.8, 'Overhead willow root arches keep high street/flight clearance');
  }
});

test('Villager routines enforce 0.2m arrival tolerance, smooth yaw interpolation, and obstacle/NPC collision pause-to-idle', () => {
  assert.ok(NPC_ARRIVAL_TOLERANCE >= 0.2);

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const mockMatSet = {
    makeMat: (params: THREE.MeshLambertMaterialParameters) => {
      const m = new THREE.MeshLambertMaterial(params);
      mats.push(m);
      return m;
    },
  } as unknown as Ps1MaterialSet;
  const trackGeo = <T extends THREE.BufferGeometry>(g: T) => {
    geos.push(g);
    return g;
  };

  try {
    const pool = createVillagerAssetPool(mockMatSet, trackGeo, textures);
    const centerA = TOWN_CENTER_BY_ID.mushroom_skylight;

    // 1. Arrival tolerance & smooth yaw (no 180-deg snap on a single frame or close-target jitter)
    const profileA = createVillagerAppearanceProfile({
      seedKey: 'townsfolk_test_a',
      townId: 'mushroom_skylight',
      role: 'townsfolk',
      variantIndex: 1,
    });
    const rigA = buildVillagerModel(pool, profileA, 0.1);
    rigA.group.rotation.y = Math.PI; // initially facing South (-Z)
    rigA.group.visible = true;

    const npcClose: TownResidentVisual = {
      id: 'townsfolk_test_a',
      townId: 'mushroom_skylight',
      role: 'townsfolk',
      name: 'Teste A',
      group: rigA.group,
      rig: rigA,
      baseY: 0,
      phase: 0.1,
      homeX: -17.5,
      homeZ: -17.5,
      homeRotY: 0,
      doorX: -19.5,
      doorZ: -17.5,
      sidewalkX: -17.5,
      sidewalkZ: -17.5,
      currentX: -2.35,
      currentZ: -0.15, // 0.15m away (< 0.2m tolerance) from target (-2.35, 0)
      routineState: 'walking_street',
      stateTimer: 12,
      waypointIndex: 0,
      speed: 1.5,
      waypoints: [{ x: -2.35, z: 0.0 }],
    };

    const initialYaw = rigA.group.rotation.y;
    updateTownVillagerRoutines([npcClose], 0.05, 0.05, centerA.x, centerA.z);
    // Should pause into plaza_pause without snapping rotation when already within 0.2m tolerance
    assert.equal(npcClose.routineState, 'plaza_pause');
    assert.ok(
      Math.abs(rigA.group.rotation.y - initialYaw) < 0.8,
      'Yaw turns smoothly instead of snapping 180 degrees in a single frame'
    );

    // 2. Smooth yaw turning while walking far target (target North, starting yaw South = PI)
    const npcTurn: TownResidentVisual = {
      ...npcClose,
      id: 'townsfolk_test_turn',
      group: new THREE.Group(),
      rig: undefined,
      currentX: -2.35,
      currentZ: -10.0,
      routineState: 'walking_street',
      stateTimer: 12,
      waypointIndex: 0,
      waypoints: [
        { x: -2.35, z: 0.0 },
        { x: 2.35, z: 0.0 },
      ],
    };
    npcTurn.group.visible = true;
    npcTurn.group.rotation.y = Math.PI;
    updateTownVillagerRoutines([npcTurn], 0.05, 0.05, centerA.x, centerA.z);
    assert.ok(
      Math.abs(npcTurn.group.rotation.y) > 0.5,
      'Walking yaw interpolates smoothly across frames rather than snapping to 0 immediately'
    );

    // 3. NPC-to-NPC collision stops movement & pauses walking legs to idle, then switches waypoint after wait
    const rigB = buildVillagerModel(pool, profileA, 0.2);
    rigB.group.visible = true;
    const npcWalker: TownResidentVisual = {
      id: 'walker_1',
      townId: 'mushroom_skylight',
      role: 'townsfolk',
      name: 'Walker',
      group: rigB.group,
      rig: rigB,
      baseY: 0,
      phase: 0.2,
      homeX: -17.5,
      homeZ: -17.5,
      homeRotY: 0,
      doorX: -19.5,
      doorZ: -17.5,
      sidewalkX: -17.5,
      sidewalkZ: -17.5,
      currentX: -2.35,
      currentZ: -0.75, // 0.75m south of blocker (< 0.85m clearance) moving North
      routineState: 'walking_street',
      stateTimer: 12,
      waypointIndex: 0,
      speed: 1.6,
      waypoints: [
        { x: -2.35, z: 12.0 },
        { x: -17.5, z: 17.5 },
      ],
    };
    const blockerGroup = new THREE.Group();
    blockerGroup.visible = true;
    const npcBlocker: TownResidentVisual = {
      ...npcWalker,
      id: 'blocker_2',
      group: blockerGroup,
      rig: undefined,
      currentX: -2.35,
      currentZ: 0.0,
      routineState: 'plaza_pause',
      stateTimer: 5.0,
    };

    updateTownVillagerRoutines([npcWalker, npcBlocker], 0.05, 0.5, centerA.x, centerA.z);
    assert.equal(npcWalker.currentZ, -0.75, 'Blocked NPC stops instead of overlapping another NPC');
    assert.equal(rigB.legLPivot.rotation.x, 0, 'Blocked NPC pauses walk cycle in idle pose');

    // Waiting past blocked timeout advances waypoint cleanly into pause
    for (let i = 0; i < 16; i++) {
      updateTownVillagerRoutines([npcWalker, npcBlocker], 0.1, 0.6 + i * 0.1, centerA.x, centerA.z);
    }
    assert.equal(npcWalker.routineState, 'plaza_pause');
    assert.equal(npcWalker.waypointIndex, 1);

    // 4. Street waypoints have zero 180-deg ping-pong reversals, stay off building blocks, and cross canals only on bridges
    for (const side of ['west', 'east'] as const) {
      for (const lane of [-0.55, 0, 0.55]) {
        const loop = buildTownStreetWaypoints(side, 0, lane);
        for (let i = 0; i < loop.length; i++) {
          const prev = loop[(i - 1 + loop.length) % loop.length];
          const cur = loop[i];
          const next = loop[(i + 1) % loop.length];
          const d1x = cur.x - prev.x;
          const d1z = cur.z - prev.z;
          const d2x = next.x - cur.x;
          const d2z = next.z - cur.z;
          const len1 = Math.hypot(d1x, d1z);
          const len2 = Math.hypot(d2x, d2z);
          assert.ok(len1 > 1.0 && len2 > 1.0, 'Waypoints are spaced cleanly along street grid');
          const cosTurn = (d1x * d2x + d1z * d2z) / (len1 * len2);
          assert.ok(cosTurn > -0.95, `Street loop must not ping-pong 180 degrees (cos=${cosTurn})`);

          // Sample midpoint against building blocks and canal bridges
          const midX = (cur.x + next.x) * 0.5;
          const midZ = (cur.z + next.z) * 0.5;
          for (const block of TOWN_BLOCK_SLOTS) {
            const insideBlock =
              midX > block.minX && midX < block.maxX && midZ > block.minZ && midZ < block.maxZ;
            assert.equal(insideBlock, false, `Street segment (${midX},${midZ}) stays outside block ${block.id}`);
          }
          if (Math.abs(midX) < 1.48) {
            const onBridge = MIRROR_BRIDGE_Z_CENTERS.some((bz) => Math.abs(midZ - bz) <= 2.65);
            assert.equal(onBridge, true, `Canal crossing at (${midX},${midZ}) uses a real bridge`);
          }
        }
      }
    }

    // 5. Outer garment anti-z-fighting clearances & swing clamping
    for (const role of ['recipient', 'townsfolk', 'shopkeeper'] as const) {
      for (let v = 0; v < 4; v++) {
        const prof = createVillagerAppearanceProfile({
          seedKey: `garment_check_${role}_${v}`,
          townId: 'mushroom_skylight',
          role,
          variantIndex: v,
        });
        const rig = buildVillagerModel(pool, prof, 0.3 * v);
        updateVillagerRigPose(rig, {
          dt: 0.05,
          elapsed: 1.1,
          phase: 0.3 * v,
          moving: true,
          speed: 1.6,
          npcX: 0,
          npcZ: 0,
          npcYaw: 0,
        });
        if (rig.garmentSwingPivot) {
          if (prof.garmentStyle === 'cape') {
            assert.ok(rig.garmentSwingPivot.rotation.x >= 0.08, 'Cape swings strictly outward away from back torso');
          } else if (prof.garmentStyle === 'apron' || prof.garmentStyle === 'shawl') {
            assert.ok(rig.garmentSwingPivot.rotation.x <= -0.04, 'Front garment swings strictly outward away from chest');
          }
        }
      }
    }
  } finally {
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  }
});

import {
  advanceBlackCutsceneInput,
  AMANITA_STAGING_DURATION_SEC,
  buildBlackCutsceneHudView,
  canTriggerBreathRevelation,
  canTriggerForestNightDay7,
  computeSkyTitleFraming,
  computeSkyTitleWorldDimensions,
  createInitialHardNightTracker,
  fitSkyTitleCanvasLines,
  getCutscenePunctuationPauseSec,
  getNarrativeContinuePrompt,
  getSkyTitleText,
  hasSeenNarrativeCutscene,
  isPointAtThreeKeysAltar,
  isPointInAmanitaWorkshop,
  isPointInMirrorMeetingHall,
  isSpeakableCutsceneToken,
  markNarrativeCutsceneSeen,
  NARRATIVE_CUTSCENE_IDS,
  NARRATIVE_CUTSCENE_SCRIPTS,
  normalizeAngleRad,
  sanitizeNarrativeCutsceneFlags,
  SKY_TITLE_CANVAS_HEIGHT,
  SKY_TITLE_CANVAS_WIDTH,
  SKY_TITLE_DISTANCE,
  SKY_TITLE_FADE_IN_SEC,
  SKY_TITLE_FADE_OUT_SEC,
  SKY_TITLE_HEIGHT_Y,
  SKY_TITLE_LOCK_HOLD_SEC,
  startAmanitaStaging,
  startBlackCutscene,
  startSkyTitleCutscene,
  stepAmanitaStaging,
  stepBlackCutscene,
  stepSkyTitleCutscene,
} from './narrativeCutscenes';

test('narrative cutscene scripts cover all 11 cutscenes in PT-BR & EN with proper reveal modes and timing', () => {
  assert.equal(NARRATIVE_CUTSCENE_IDS.length, 11);
  assert.equal(getSkyTitleText('pt-BR'), 'Entregas Noturnas');
  assert.equal(getSkyTitleText('en'), 'Night Deliveries');
  assert.equal(getNarrativeContinuePrompt('pt-BR'), 'Clique qualquer botão para continuar');
  assert.equal(getNarrativeContinuePrompt('en'), 'Click or press any key to continue');

  for (const id of NARRATIVE_CUTSCENE_IDS) {
    if (id === 'title_sky') continue;
    const script = NARRATIVE_CUTSCENE_SCRIPTS[id];
    assert.ok(script, `Missing script for ${id}`);
    assert.ok(script.slides.length >= 1);
    assert.ok(script.fadeOutSec > script.fadeInSec, `${id} fade-out must be slower than fade-in`);
    for (const slide of script.slides) {
      assert.ok(slide.pt.trim().length > 0);
      assert.ok(slide.en.trim().length > 0);
    }
    if (id === 'amanita_workshop') {
      assert.equal(script.revealMode, 'char');
    } else {
      assert.equal(script.revealMode, 'word');
    }
  }
  assert.equal(NARRATIVE_CUTSCENE_SCRIPTS.breath_revelation.slides.length, 3);
});

test('black screen cutscenes reveal progressively, fast-complete on input, chain breath_revelation continuously, and support letter-by-letter for amanita_workshop', () => {
  let state = startBlackCutscene('breath_revelation', 'pt-BR');
  assert.equal(state.active, true);
  assert.equal(state.phase, 'fade_in');

  state = advanceBlackCutsceneInput(state);
  assert.equal(state.phase, 'fade_in');

  for (let i = 0; i < 20; i++) {
    state = stepBlackCutscene(state, 0.1).next;
  }
  assert.equal(state.phase, 'revealing');
  assert.equal(state.backdropAlpha, 1);

  state = stepBlackCutscene(state, 0.5).next;
  const partialView = buildBlackCutsceneHudView(state);
  assert.ok(partialView && partialView.visibleText.length > 0);
  assert.equal(partialView.showContinuePrompt, false);

  state = advanceBlackCutsceneInput(state);
  assert.equal(state.phase, 'waiting');
  const waitingView = buildBlackCutsceneHudView(state);
  assert.equal(waitingView?.showContinuePrompt, true);
  assert.equal(waitingView?.continuePromptText, 'Clique qualquer botão para continuar');

  for (let slide = 1; slide < 3; slide++) {
    state = advanceBlackCutsceneInput(state);
    assert.equal(state.phase, 'slide_gap');
    for (let i = 0; i < 12; i++) {
      state = stepBlackCutscene(state, 0.1).next;
      assert.equal(state.backdropAlpha, 1, 'Backdrop stays pure black between chained slides');
    }
    assert.equal(state.slideIndex, slide);
    state = advanceBlackCutsceneInput(state);
    assert.equal(state.phase, 'waiting');
  }

  state = advanceBlackCutsceneInput(state);
  assert.equal(state.phase, 'fade_out');
  let finished = false;
  for (let i = 0; i < 30; i++) {
    const res = stepBlackCutscene(state, 0.1);
    state = res.next;
    if (res.finished) {
      finished = true;
      break;
    }
  }
  assert.equal(finished, true);
  assert.equal(state.active, false);

  let charState = startBlackCutscene('amanita_workshop', 'en');
  for (let i = 0; i < 12; i++) {
    charState = stepBlackCutscene(charState, 0.1).next;
  }
  assert.equal(charState.phase, 'revealing');
  charState = stepBlackCutscene(charState, 0.05).next;
  const charView = buildBlackCutsceneHudView(charState);
  assert.ok(charView && charView.visibleText.length >= 1 && charView.visibleText.length <= 5);
});

test('sky title cutscene locks movement initially then unlocks while fading out slowly', () => {
  let sky = startSkyTitleCutscene();
  assert.equal(sky.active, true);
  assert.equal(sky.movementLocked, true);

  const lockDuration = SKY_TITLE_FADE_IN_SEC + SKY_TITLE_LOCK_HOLD_SEC;
  let elapsed = 0;
  while (elapsed < lockDuration - 0.15) {
    sky = stepSkyTitleCutscene(sky, 0.1);
    elapsed += 0.1;
    assert.equal(sky.movementLocked, true);
  }
  for (let i = 0; i < 5; i++) {
    sky = stepSkyTitleCutscene(sky, 0.1);
  }
  assert.equal(sky.phase, 'fade_out');
  assert.equal(sky.movementLocked, false);
  assert.ok(sky.opacity > 0.5 && sky.opacity <= 1);

  for (let i = 0; i < Math.ceil(SKY_TITLE_FADE_OUT_SEC / 0.1) + 2; i++) {
    sky = stepSkyTitleCutscene(sky, 0.1);
  }
  assert.equal(sky.active, false);
  assert.equal(sky.opacity, 0);
});

test('amanita staging, landmark zone detectors, breath_revelation gate, and save persistence work properly', () => {
  let staging = startAmanitaStaging(0.5, -0.1);
  let sawPositiveYaw = false;
  let sawNegativeYaw = false;
  let completed = false;
  for (let i = 0; i < Math.ceil(AMANITA_STAGING_DURATION_SEC / 0.05) + 2; i++) {
    const res = stepAmanitaStaging(staging, 0.05);
    staging = res.next;
    if (staging.yawOffset > 0.15) sawPositiveYaw = true;
    if (staging.yawOffset < -0.15) sawNegativeYaw = true;
    if (res.completed) {
      completed = true;
      break;
    }
  }
  assert.equal(sawPositiveYaw, true);
  assert.equal(sawNegativeYaw, true);
  assert.equal(completed, true);

  assert.equal(
    isPointInAmanitaWorkshop(
      TOWN_A.x + AMANITA_WORKSHOP_LOCAL.centerX,
      TOWN_A.z + AMANITA_WORKSHOP_LOCAL.centerZ
    ),
    true
  );
  assert.equal(
    isPointInMirrorMeetingHall(
      TOWN_B.x + MIRROR_MEETING_HALL_LOCAL.centerX,
      TOWN_B.z + MIRROR_MEETING_HALL_LOCAL.centerZ
    ),
    true
  );
  assert.equal(isPointAtThreeKeysAltar(THREE_KEYS_CLEARING.x, THREE_KEYS_CLEARING.z), true);

  const tracker = createInitialHardNightTracker();
  tracker.spentNightOutsideSeconds = 45;
  tracker.facedColdOrRain = true;

  assert.equal(
    canTriggerBreathRevelation({
      completedDeliveriesCount: 14,
      alreadySeen: false,
      tracker,
      healthRatio: 0.4,
      staminaRatio: 0.4,
      oilRatio: 0.2,
      openingDoorFromOutside: true,
    }),
    false
  );
  assert.equal(
    canTriggerBreathRevelation({
      completedDeliveriesCount: 15,
      alreadySeen: false,
      tracker,
      healthRatio: 0.9,
      staminaRatio: 0.9,
      oilRatio: 0.9,
      openingDoorFromOutside: true,
    }),
    false
  );
  assert.equal(
    canTriggerBreathRevelation({
      completedDeliveriesCount: 15,
      alreadySeen: false,
      tracker,
      healthRatio: 0.5,
      staminaRatio: 0.9,
      oilRatio: 0.9,
      openingDoorFromOutside: true,
    }),
    true
  );
  assert.equal(
    canTriggerBreathRevelation({
      completedDeliveriesCount: 15,
      alreadySeen: true,
      tracker,
      healthRatio: 0.3,
      staminaRatio: 0.3,
      oilRatio: 0.2,
      openingDoorFromOutside: true,
    }),
    false
  );

  let flags = sanitizeNarrativeCutsceneFlags({ opening: true, unknown_id: true });
  assert.equal(hasSeenNarrativeCutscene(flags, 'opening'), true);
  assert.equal(hasSeenNarrativeCutscene(flags, 'mirror_1'), false);
  flags = markNarrativeCutsceneSeen(flags, 'mirror_1');
  assert.equal(hasSeenNarrativeCutscene(flags, 'mirror_1'), true);

  const saved = sanitizeSerializableProgress({
    version: 1,
    day: 5,
    hourFloat: 20,
    score: 100,
    bestScore: 200,
    barkCoins: 50,
    bestiary: {
      unlocked: true,
      discoveredIds: [],
      lastPage: 0,
      narrativeCutscenes: flags,
      monsterPhotosTaken: 10,
    },
  });
  assert.ok(saved);
  assert.ok(Object.keys(saved).length <= 40);
  assert.equal(saved.bestiary?.narrativeCutscenes?.opening, true);
  assert.equal(saved.bestiary?.narrativeCutscenes?.mirror_1, true);
  assert.equal(saved.bestiary?.monsterPhotosTaken, 10);
});

test('after breath_revelation is seen, crouched Muscimol causes nearby fog monsters to pause momentarily before acting', () => {
  const m = createMonsterSimState('crouch-notice-test', 'tall_big_eyes', 0, 10);
  const ev = stepMonsterAI(
    m,
    {
      x: 0,
      z: 0,
      forwardX: 0,
      forwardZ: 1,
      speed: 0.8,
      lookDelta: 0,
      lanternState: 'low',
      isMounted: false,
      inCabin: false,
      speedMult: 1,
      crouching: true,
      breathRevelationSeen: true,
    },
    0.05
  );
  assert.ok(
    (m.crouchNoticeTimer ?? 0) > 0.5,
    'Monster briefly pauses and turns head when noticing crouched Muscimol post-revelation'
  );
  assert.equal(Boolean(ev.triggeredJumpscare), false);
});

test('Villagers eliminate idle rotation flicker, invalid target walking, and front-torso cape clipping', () => {
  assert.equal(NPC_ARRIVAL_TOLERANCE, 0.3);

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const mockMatSet = {
    makeMat: (params: THREE.MeshLambertMaterialParameters) => {
      const m = new THREE.MeshLambertMaterial(params);
      mats.push(m);
      return m;
    },
  } as unknown as Ps1MaterialSet;
  const trackGeo = <T extends THREE.BufferGeometry>(g: T) => {
    geos.push(g);
    return g;
  };

  try {
    const pool = createVillagerAssetPool(mockMatSet, trackGeo, textures);
    const center = TOWN_CENTER_BY_ID.mushroom_skylight;

    // 1. plaza_pause keeps NPC idle without rotating toward homeRotY when stopped
    const rigIdle = buildVillagerModel(pool, createVillagerAppearanceProfile({
      seedKey: 'idle_yaw_test',
      townId: 'mushroom_skylight',
      role: 'townsfolk',
      variantIndex: 0,
    }), 0.25);
    rigIdle.group.visible = true;
    rigIdle.group.rotation.y = 1.42;
    const idleNpc: TownResidentVisual = {
      id: 'idle_yaw_test',
      townId: 'mushroom_skylight',
      role: 'townsfolk',
      name: 'Idle',
      group: rigIdle.group,
      rig: rigIdle,
      baseY: 0,
      phase: 0.25,
      homeX: -17.5,
      homeZ: -17.5,
      homeRotY: -1.5,
      doorX: -19.5,
      doorZ: -17.5,
      sidewalkX: -17.5,
      sidewalkZ: -17.5,
      currentX: -2.35,
      currentZ: 0.0,
      routineState: 'plaza_pause',
      stateTimer: 4.0,
      waypointIndex: 0,
      speed: 1.5,
      currentSpeed: 0,
      waypoints: [{ x: -2.35, z: 0 }, { x: 2.35, z: 0 }],
    };
    updateTownVillagerRoutines([idleNpc], 0.1, 1.0, center.x, center.z);
    assert.equal(rigIdle.group.rotation.y, 1.42, 'Idle NPC does not rotate while stopped');
    assert.equal(idleNpc.currentSpeed, 0);
    assert.equal(rigIdle.legLPivot.rotation.x, 0);

    // 2. Invalid/NaN target halts walking & rotation safely
    const invalidNpc: TownResidentVisual = {
      ...idleNpc,
      id: 'invalid_target_test',
      routineState: 'walking_street',
      waypoints: [{ x: Number.NaN, z: 0 }],
      waypointIndex: 0,
      currentSpeed: 1.5,
    };
    rigIdle.group.rotation.y = 0.85;
    updateTownVillagerRoutines([invalidNpc], 0.05, 1.5, center.x, center.z);
    assert.equal(invalidNpc.routineState, 'plaza_pause');
    assert.equal(invalidNpc.currentSpeed, 0);
    assert.equal(rigIdle.group.rotation.y, 0.85);
    assert.equal(rigIdle.legLPivot.rotation.x, 0);

    // 3. Back-only cape stays strictly behind shoulders (-Z) so it never clips through chest/arms
    const capePos = pool.geos.cape.getAttribute('position');
    assert.ok(capePos, 'Cape geometry exposes position attribute');
    for (let i = 0; i < capePos.count; i++) {
      assert.ok(
        capePos.getZ(i) <= 0.001,
        `Cape arc stays behind back torso (found z=${capePos.getZ(i)})`
      );
    }
    const capeProfile = createVillagerAppearanceProfile({
      seedKey: 'cape_garment_forced',
      townId: 'mushroom_skylight',
      role: 'townsfolk',
      variantIndex: 2,
    });
    const capeRig = buildVillagerModel(pool, { ...capeProfile, garmentStyle: 'cape' }, 0);
    assert.ok(capeRig.garmentSwingPivot, 'Cape rig builds swing pivot');
    assert.ok(
      capeRig.garmentSwingPivot.position.z < 0,
      'Cape swing pivot sits behind back shoulders'
    );
  } finally {
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  }
});

test('Claraboia giant bioluminescent mushrooms stay strictly clear of every house, roof, and workshop', () => {
  const boxes = getClaraboiaBuildingExclusionBoxes(0.65);
  assert.ok(boxes.length === TOWN_BLOCK_SLOTS.length + 1, 'Includes all town blocks plus Amanita workshop');

  for (const spec of CLARABOIA_GIANT_MUSHROOM_SPECS) {
    const check = evaluateGiantMushroomClearance(spec, 1.15, boxes);
    assert.equal(
      check.clear,
      true,
      `Giant mushroom at (${spec.bx}, ${spec.bz}) must clear all buildings across full height & cap (blockedAt=${check.blockedAt})`
    );
  }

  // Intentionally intersecting mushroom inside b_1_1 block must be rejected
  assert.equal(
    isPointClearOfClaraboiaBuildings(-11.0, 2.0, -9.0, 0.75, boxes),
    false,
    'Point inside b_1_1 house footprint is rejected'
  );
  assert.equal(
    evaluateGiantMushroomClearance(
      {
        bx: -11.0,
        bz: -9.0,
        cx: -11.0,
        cz: -9.0,
        h: 13.0,
        r: 4.5,
        pal: 0,
      },
      1.15,
      boxes
    ).clear,
    false,
    'Mushroom intersecting a building is caught and filtered by clearance validator'
  );
});

test('Night sky title fits both languages inside safe canvas margins without clipping and scales to 90% width', () => {
  assert.equal(SKY_TITLE_CANVAS_WIDTH, 1024);
  assert.equal(SKY_TITLE_CANVAS_HEIGHT, 256);

  // Approximate crisp pixel font advance (~0.72 * fontSize per glyph)
  const measurePixel = (candidate: string, fontSizePx: number) =>
    candidate.length * fontSizePx * 0.72;

  for (const raw of [
    getSkyTitleText('pt-BR').toUpperCase(),
    getSkyTitleText('en').toUpperCase(),
    'ENTREGAS NOTURNAS MISTERIOSAS',
  ]) {
    const layout = fitSkyTitleCanvasLines(raw, measurePixel);
    assert.ok(layout.lines.length >= 1 && layout.lines.length <= 2);
    assert.ok(
      layout.maxMeasuredWidth <= layout.safeMaxTextWidth,
      `"${raw}" measured (${layout.maxMeasuredWidth}) fits inside safeMaxTextWidth (${layout.safeMaxTextWidth})`
    );
    assert.ok(layout.fontSizePx >= 48, `Font remains large and readable (${layout.fontSizePx}px)`);
  }

  const dims = computeSkyTitleWorldDimensions(70, 16 / 9, SKY_TITLE_DISTANCE);
  const expectedVisibleWidth = 2 * SKY_TITLE_DISTANCE * Math.tan((70 * Math.PI) / 360) * (16 / 9);
  assert.ok(Math.abs(dims.width - expectedVisibleWidth * 0.9) < 0.01);
  assert.ok(Math.abs(dims.width / dims.height - 4) < 0.001);
  assert.ok(
    SKY_TITLE_HEIGHT_Y >= 12.8 && SKY_TITLE_HEIGHT_Y <= 15.0 && SKY_TITLE_DISTANCE >= 40,
    `Sky title sits higher above canopy (${SKY_TITLE_HEIGHT_Y}m) so treetops graze only base of letters (${SKY_TITLE_DISTANCE}m)`
  );
});

test('All 3 town citizens displace along real street routes without getting stuck walking in place', () => {
  const root = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const fallbackMat = new THREE.MeshLambertMaterial({ color: 0x808080 });
  mats.push(fallbackMat);

  const mockMatSet = new Proxy(
    {
      makeMat: (params: THREE.MeshLambertMaterialParameters) => {
        const m = new THREE.MeshLambertMaterial(params);
        mats.push(m);
        return m;
      },
    },
    {
      get(target, prop, receiver) {
        if (prop in target) return Reflect.get(target, prop, receiver);
        return fallbackMat;
      },
    }
  ) as unknown as Ps1MaterialSet;

  const trackGeo = <T extends THREE.BufferGeometry>(g: T) => {
    geos.push(g);
    return g;
  };

  try {
    const built = buildThreeTowns(
      root,
      mockMatSet,
      [],
      [],
      [],
      trackGeo,
      (m) => {
        mats.push(m);
        return m;
      },
      fallbackMat,
      () => {},
      textures
    );

    // Unpin all recipients (simulate houses without active pending orders) and step all 3 towns for 55 seconds
    syncTownVillagerOrders(built.townResidents, []);

    const pathTravelledById = new Map<string, number>();
    const prevPosById = new Map<string, { x: number; z: number }>();
    for (const res of built.townResidents) {
      pathTravelledById.set(res.id, 0);
      prevPosById.set(res.id, { x: res.currentX, z: res.currentZ });
    }

    for (let step = 0; step < 1100; step++) {
      const elapsed = step * 0.05;
      // Cycle player center every 11s across towns so all 3 towns receive rig updates
      const focusTownId = (['mushroom_skylight', 'mirror_bridge', 'willow_root'] as const)[
        Math.floor(step / 220) % 3
      ];
      const focusCenter = TOWN_CENTER_BY_ID[focusTownId];
      updateTownVillagerRoutines(built.townResidents, 0.05, elapsed, focusCenter.x, focusCenter.z);

      for (const res of built.townResidents) {
        const prev = prevPosById.get(res.id)!;
        const stepDist = Math.hypot(res.currentX - prev.x, res.currentZ - prev.z);
        pathTravelledById.set(res.id, (pathTravelledById.get(res.id) ?? 0) + stepDist);
        prev.x = res.currentX;
        prev.z = res.currentZ;

        // World mesh group.position stays synchronized with logical coordinates
        assert.ok(
          Math.hypot(res.group.position.x - res.currentX, res.group.position.z - res.currentZ) < 1e-4,
          `${res.id} group.position matches currentX/currentZ`
        );

        // Walking residents stay strictly outside solid interior blocks (except at own doorway) and off-bridge canal water
        if (res.routineState === 'walking_street' || res.routineState === 'returning_home') {
          const nearDoor = Math.hypot(res.currentX - res.doorX, res.currentZ - res.doorZ) <= 1.3;
          if (!nearDoor) {
            for (const block of TOWN_BLOCK_SLOTS) {
              const insideBlock =
                res.currentX > block.minX - 0.1 &&
                res.currentX < block.maxX + 0.1 &&
                res.currentZ > block.minZ - 0.1 &&
                res.currentZ < block.maxZ + 0.1;
              assert.equal(insideBlock, false, `${res.id} stayed out of block ${block.id}`);
            }
          }
          if (res.townId === 'mirror_bridge' && Math.abs(res.currentX) < 1.45) {
            const onBridge = MIRROR_BRIDGE_Z_CENTERS.some((bz) => Math.abs(res.currentZ - bz) <= 2.7);
            assert.equal(onBridge, true, `${res.id} crossed canal strictly on bridge deck`);
          }
        }
      }
    }

    // Verify every single townsfolk and unpinned recipient across ALL 3 towns physically traversed town streets
    for (const townId of ['mushroom_skylight', 'mirror_bridge', 'willow_root'] as const) {
      const townNpcs = built.townResidents.filter((r) => r.townId === townId);
      const mobileNpcs = townNpcs.filter((r) => r.role === 'townsfolk' || r.role === 'recipient');
      assert.equal(mobileNpcs.length, 12, `${townId} has 6 recipients + 6 townsfolk`);
      for (const npc of mobileNpcs) {
        const traveled = pathTravelledById.get(npc.id) ?? 0;
        assert.ok(
          traveled > 10.0,
          `${townId} citizen ${npc.id} must physically walk across town (traveled=${traveled.toFixed(2)}m)`
        );
      }
    }
  } finally {
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  }
});

test('Clarabóia dos Cogumelos citizens all wear stylized low-poly mushroom hats with strictly unique colors', () => {
  const root = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const fallbackMat = new THREE.MeshLambertMaterial({ color: 0x808080 });
  mats.push(fallbackMat);

  const mockMatSet = new Proxy(
    {
      makeMat: (params: THREE.MeshLambertMaterialParameters) => {
        const m = new THREE.MeshLambertMaterial(params);
        mats.push(m);
        return m;
      },
    },
    {
      get(target, prop, receiver) {
        if (prop in target) return Reflect.get(target, prop, receiver);
        return fallbackMat;
      },
    }
  ) as unknown as Ps1MaterialSet;

  const trackGeo = <T extends THREE.BufferGeometry>(g: T) => {
    geos.push(g);
    return g;
  };

  try {
    const built = buildThreeTowns(
      root,
      mockMatSet,
      [],
      [],
      [],
      trackGeo,
      (m) => {
        mats.push(m);
        return m;
      },
      fallbackMat,
      () => {},
      textures
    );

    const claraboyaCitizens = built.townResidents.filter((r) => r.townId === 'mushroom_skylight');
    assert.equal(claraboyaCitizens.length, 14, 'Clarabóia has 2 shopkeepers + 6 recipients + 6 townsfolk');

    const hatColors = new Set<number>();
    const heroCrimsonColors = new Set([0xa61c2a, 0xc92c3b, 0x8c1120]);

    for (const citizen of claraboyaCitizens) {
      assert.ok(citizen.rig, `${citizen.id} has a built VillagerRig`);
      const prof = citizen.rig.profile;
      assert.equal(prof.hatStyle, 'mushroom_cap', `${citizen.id} wears a mushroom_cap hat`);
      assert.equal(
        heroCrimsonColors.has(prof.hatHex),
        false,
        `${citizen.id} hat color (${prof.hatHex.toString(16)}) stays distinct from protagonist crimson`
      );
      hatColors.add(prof.hatHex);

      // Verify bounding box stays grounded & within villager scale, and hat includes dome + gills + spots
      citizen.rig.group.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(citizen.rig.bodyRoot);
      const minLocalY = box.min.y - citizen.baseY;
      const maxLocalY = box.max.y - citizen.baseY;
      assert.ok(minLocalY > -0.015 && minLocalY < 0.015, `${citizen.id} boots rest at floor (minY=${minLocalY})`);
      assert.ok(maxLocalY > 1.4 && maxLocalY < 1.85, `${citizen.id} height (${maxLocalY}) fits stylized scale`);
      assert.ok(citizen.rig.headPivot.children.length >= 10, `${citizen.id} head includes mushroom cap group`);
    }

    assert.equal(
      hatColors.size,
      14,
      `Every Clarabóia citizen has a distinct hat color (${hatColors.size}/14)`
    );
    assert.equal(new Set(CLARABOIA_MUSHROOM_HAT_PALETTE).size, 14);
  } finally {
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  }
});

test('opening black screen text uses gradual per-word soft fade-in in PT-BR & EN and keeps continue prompt', () => {
  for (const lang of ['pt-BR', 'en'] as const) {
    let state = startBlackCutscene('opening', lang);
    assert.equal(state.phase, 'fade_in');

    // Step past initial backdrop fade-in (1.05s)
    for (let i = 0; i < 12; i++) {
      state = stepBlackCutscene(state, 0.1).next;
    }
    assert.equal(state.phase, 'revealing');

    // Capture smooth intermediate alphas across early revealing frames (gradual fade, never 0->1 snap)
    const firstWordAlphas: number[] = [];
    for (let i = 0; i < 14; i++) {
      state = stepBlackCutscene(state, 0.05).next;
      const view = buildBlackCutsceneHudView(state);
      assert.ok(view && view.revealTokens && view.revealTokens.length === 12);
      firstWordAlphas.push(view.revealTokens[0].alpha);
    }

    assert.ok(
      firstWordAlphas.some((a) => a > 0.05 && a < 0.95),
      `Opening first word must fade in smoothly (${firstWordAlphas.join(',')})`
    );
    for (let i = 1; i < firstWordAlphas.length; i++) {
      assert.ok(
        firstWordAlphas[i] >= firstWordAlphas[i - 1],
        'Word fade-in opacity increases monotonically'
      );
    }

    // Step until all words finish soft fade-in and reach waiting state
    for (let i = 0; i < 200 && state.phase === 'revealing'; i++) {
      state = stepBlackCutscene(state, 0.05).next;
    }
    assert.equal(state.phase, 'waiting');
    const waitStartView = buildBlackCutsceneHudView(state)!;
    assert.equal(waitStartView.showContinuePrompt, true);
    assert.equal(waitStartView.continuePromptAlpha, 0);
    assert.ok(waitStartView.revealTokens!.every((tok) => tok.alpha === 1));
    assert.equal(
      waitStartView.visibleText,
      lang === 'en'
        ? NARRATIVE_CUTSCENE_SCRIPTS.opening.slides[0].en
        : NARRATIVE_CUTSCENE_SCRIPTS.opening.slides[0].pt
    );

    // Continue prompt also fades in smoothly during waiting (step 3 x 0.1s frames = 0.3s)
    for (let i = 0; i < 3; i++) {
      state = stepBlackCutscene(state, 0.1).next;
    }
    const waitMidView = buildBlackCutsceneHudView(state)!;
    assert.ok(waitMidView.continuePromptAlpha > 0.2 && waitMidView.continuePromptAlpha < 1);
  }

  const overlaySrc = fs.readFileSync(
    fileURLToPath(new URL('../components/NarrativeCutsceneOverlay.tsx', import.meta.url)),
    'utf8'
  );
  assert.ok(overlaySrc.includes('cutscene.revealTokens'));
  assert.ok(overlaySrc.includes('cutscene.continuePromptAlpha'));
});

test('night forest breath revelation triggers strictly on Day 7 at night inside forest (never Day 2) and restores control', () => {
  assert.equal(
    NARRATIVE_CUTSCENE_SCRIPTS.forest_night_day7.slides[0].pt,
    'Vim do sopro, elas me caçam porque sou a parte que faltou.'
  );
  assert.equal(
    NARRATIVE_CUTSCENE_SCRIPTS.forest_night_day7.slides[0].en,
    'I came from the breath, they hunt me because I am the part that was missing.'
  );

  // Never triggers on Day 2 (or Days 1..6 or Day 8+)
  for (const d of [1, 2, 3, 4, 5, 6, 8, 10]) {
    assert.equal(
      canTriggerForestNightDay7({
        day: d,
        isNight: true,
        inCabinSafeZone: false,
        inTownSanctuary: false,
        skyTitleActive: false,
        distFromCabin: 32,
        alreadySeen: false,
      }),
      false,
      `Must NOT trigger on Day ${d}`
    );
  }

  // Does not trigger on Day 7 during daytime, inside cabin/town, too close to cabin, or if already seen
  assert.equal(
    canTriggerForestNightDay7({
      day: 7,
      isNight: false,
      inCabinSafeZone: false,
      inTownSanctuary: false,
      skyTitleActive: false,
      distFromCabin: 32,
      alreadySeen: false,
    }),
    false
  );
  assert.equal(
    canTriggerForestNightDay7({
      day: 7,
      isNight: true,
      inCabinSafeZone: true,
      inTownSanctuary: false,
      skyTitleActive: false,
      distFromCabin: 32,
      alreadySeen: false,
    }),
    false
  );
  assert.equal(
    canTriggerForestNightDay7({
      day: 7,
      isNight: true,
      inCabinSafeZone: false,
      inTownSanctuary: true,
      skyTitleActive: false,
      distFromCabin: 32,
      alreadySeen: false,
    }),
    false
  );
  assert.equal(
    canTriggerForestNightDay7({
      day: 7,
      isNight: true,
      inCabinSafeZone: false,
      inTownSanctuary: false,
      skyTitleActive: false,
      distFromCabin: 10,
      alreadySeen: false,
    }),
    false
  );
  assert.equal(
    canTriggerForestNightDay7({
      day: 7,
      isNight: true,
      inCabinSafeZone: false,
      inTownSanctuary: false,
      skyTitleActive: false,
      distFromCabin: 32,
      alreadySeen: true,
    }),
    false
  );

  // Triggers cleanly on Day 7 at night upon entering forest
  assert.equal(
    canTriggerForestNightDay7({
      day: 7,
      isNight: true,
      inCabinSafeZone: false,
      inTownSanctuary: false,
      skyTitleActive: false,
      distFromCabin: 24,
      alreadySeen: false,
    }),
    true
  );

  // Plays smoothly and restores inactive state (player movement/control) after dismiss & fade_out
  let state = startBlackCutscene('forest_night_day7', 'pt-BR');
  for (let i = 0; i < 150 && state.phase !== 'waiting'; i++) {
    state = stepBlackCutscene(state, 0.05).next;
  }
  assert.equal(state.phase, 'waiting');
  state = advanceBlackCutsceneInput(state);
  assert.equal(state.phase, 'fade_out');
  let finished = false;
  for (let i = 0; i < 50; i++) {
    const res = stepBlackCutscene(state, 0.05);
    state = res.next;
    if (res.finished) {
      finished = true;
      break;
    }
  }
  assert.equal(finished, true);
  assert.equal(state.active, false);
});

test('Town citizens exit doorways without ping-ponging, slide past head-on NPCs, track bridge deck Y, and handle invalid dt safely', () => {
  const root = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const fallbackMat = new THREE.MeshLambertMaterial({ color: 0x808080 });
  mats.push(fallbackMat);

  const mockMatSet = new Proxy(
    {
      makeMat: (params: THREE.MeshLambertMaterialParameters) => {
        const m = new THREE.MeshLambertMaterial(params);
        mats.push(m);
        return m;
      },
    },
    {
      get(target, prop, receiver) {
        if (prop in target) return Reflect.get(target, prop, receiver);
        return fallbackMat;
      },
    }
  ) as unknown as Ps1MaterialSet;

  const trackGeo = <T extends THREE.BufferGeometry>(g: T) => {
    geos.push(g);
    return g;
  };

  try {
    const built = buildThreeTowns(
      root,
      mockMatSet,
      [],
      [],
      [],
      trackGeo,
      (m) => {
        mats.push(m);
        return m;
      },
      fallbackMat,
      () => {},
      textures
    );

    // 1. Real Day-1 orders: pinned recipients stay inside waiting, while ALL unpinned recipients & townsfolk exit doorways and cover real street bounding spans
    const day1Orders = createOrdersForDay(1, 1);
    syncTownVillagerOrders(built.townResidents, day1Orders);

    const boundsById = new Map<string, { minX: number; maxX: number; minZ: number; maxZ: number }>();
    for (const res of built.townResidents) {
      boundsById.set(res.id, {
        minX: res.currentX,
        maxX: res.currentX,
        minZ: res.currentZ,
        maxZ: res.currentZ,
      });
    }

    for (let step = 0; step < 1200; step++) {
      const elapsed = step * 0.05;
      const focusTownId = (['mushroom_skylight', 'mirror_bridge', 'willow_root'] as const)[
        Math.floor(step / 200) % 3
      ];
      const focusCenter = TOWN_CENTER_BY_ID[focusTownId];
      updateTownVillagerRoutines(built.townResidents, 0.05, elapsed, focusCenter.x, focusCenter.z);

      for (const res of built.townResidents) {
        const b = boundsById.get(res.id)!;
        b.minX = Math.min(b.minX, res.currentX);
        b.maxX = Math.max(b.maxX, res.currentX);
        b.minZ = Math.min(b.minZ, res.currentZ);
        b.maxZ = Math.max(b.maxZ, res.currentZ);
      }
    }

    for (const res of built.townResidents) {
      const b = boundsById.get(res.id)!;
      const netSpan = (b.maxX - b.minX) + (b.maxZ - b.minZ);
      if (res.role === 'shopkeeper' || (res.role === 'recipient' && res.pinnedInside)) {
        assert.ok(netSpan < 0.01, `${res.id} stays at assigned shop/home post while pinned`);
      } else {
        assert.ok(
          netSpan >= 10.0,
          `${res.id} (${res.townId} ${res.role}) must genuinely traverse town streets instead of oscillating at doorway (netSpan=${netSpan.toFixed(2)}m)`
        );
      }
    }

    // 2. Head-on street-graph citizens slide past each other cleanly instead of stalling, and invalid dt (0 / NaN) still advances safely
    const gA = new THREE.Group();
    const gB = new THREE.Group();
    gA.visible = true;
    gB.visible = true;
    const npcHeadOnA: TownResidentVisual = {
      id: 'headon_a',
      townId: 'mirror_bridge',
      name: 'HeadOn A',
      role: 'townsfolk',
      group: gA,
      baseY: 0.038,
      phase: 0.4,
      homeX: -17.5,
      homeZ: -24.0,
      homeRotY: 0,
      doorX: -20.0,
      doorZ: -24.0,
      sidewalkX: -17.8,
      sidewalkZ: -24.0,
      currentX: -2.05,
      currentZ: -1.5,
      routineState: 'walking_street',
      stateTimer: 18,
      waypointIndex: 0,
      speed: 1.6,
      useStreetGraph: true,
      waypoints: [{ x: -2.05, z: 6.0 }],
    };
    const npcHeadOnB: TownResidentVisual = {
      ...npcHeadOnA,
      id: 'headon_b',
      group: gB,
      phase: 1.7,
      currentX: -2.05,
      currentZ: 1.5,
      waypoints: [{ x: -2.05, z: -6.0 }],
    };

    // Invalid dt checks (0 and NaN fall back safely without NaN coordinates or freezing)
    updateTownVillagerRoutines([npcHeadOnA], 0, 1.0, TOWN_CENTER_BY_ID.mirror_bridge.x, TOWN_CENTER_BY_ID.mirror_bridge.z);
    assert.ok(Number.isFinite(npcHeadOnA.currentZ) && npcHeadOnA.currentZ > -1.5, 'Zero dt uses safe fallback and moves NPC');
    updateTownVillagerRoutines([npcHeadOnA], Number.NaN, 1.05, TOWN_CENTER_BY_ID.mirror_bridge.x, TOWN_CENTER_BY_ID.mirror_bridge.z);
    assert.ok(Number.isFinite(npcHeadOnA.currentZ) && npcHeadOnA.currentZ > -1.48, 'NaN dt uses safe fallback without corrupting coordinates');

    // Mirror Bridge deck height check over bridge at z = 0
    assert.ok(
      sampleTownNpcSurfaceY(npcHeadOnA, 0.0, 0.0) >= 0.22,
      'Mirror Bridge canal bridge raises citizen surface height onto wooden planks (0.23m)'
    );
    assert.ok(
      sampleTownNpcSurfaceY(npcHeadOnA, -17.5, 0.0) < 0.06,
      'Regular Mirror Bridge street stays at street pavement height'
    );

    // Run head-on citizens together and verify both cross past each other cleanly
    for (let i = 0; i < 80; i++) {
      updateTownVillagerRoutines(
        [npcHeadOnA, npcHeadOnB],
        0.05,
        2.0 + i * 0.05,
        TOWN_CENTER_BY_ID.mirror_bridge.x,
        TOWN_CENTER_BY_ID.mirror_bridge.z
      );
    }
    assert.ok(npcHeadOnA.currentZ > 1.0, `Head-on NPC A slid past B and moved North (z=${npcHeadOnA.currentZ.toFixed(2)})`);
    assert.ok(npcHeadOnB.currentZ < -1.0, `Head-on NPC B slid past A and moved South (z=${npcHeadOnB.currentZ.toFixed(2)})`);
  } finally {
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  }
});

test('black-screen narrative cutscenes emit 1 muffled 8-bit typewriter cue per letter in exact visual sync with wide ±22% pitch variation and clean skip stop', () => {
  // 1. Token filtering skips whitespace, newlines, & standalone punctuation, keeps letters & digits
  assert.equal(isSpeakableCutsceneToken(''), false);
  assert.equal(isSpeakableCutsceneToken(' '), false);
  assert.equal(isSpeakableCutsceneToken('\n'), false);
  assert.equal(isSpeakableCutsceneToken('...'), false);
  assert.equal(isSpeakableCutsceneToken('—'), false);
  assert.equal(isSpeakableCutsceneToken(','), false);
  assert.equal(isSpeakableCutsceneToken('.'), false);
  assert.equal(isSpeakableCutsceneToken('ç'), true);
  assert.equal(isSpeakableCutsceneToken('7'), true);

  assert.ok(getCutscenePunctuationPauseSec('.', 'word') >= 0.25);
  assert.ok(getCutscenePunctuationPauseSec(',', 'word') >= 0.1);
  assert.equal(getCutscenePunctuationPauseSec('a', 'word'), 0);

  // 2. Opening cutscene emits exactly 1 cue per speakable letter in lockstep with charTokens (never before visible!)
  for (const lang of ['pt-BR', 'en'] as const) {
    let state = startBlackCutscene('opening', lang);
    const fullText = lang === 'en'
      ? NARRATIVE_CUTSCENE_SCRIPTS.opening.slides[0].en
      : NARRATIVE_CUTSCENE_SCRIPTS.opening.slides[0].pt;
    const expectedSpeakableLetters = Array.from(fullText).filter((ch) =>
      isSpeakableCutsceneToken(ch)
    );
    const cues: Array<{ unitIndex: number; token: string; pitchMultiplier: number; gainMultiplier: number }> = [];

    for (let i = 0; i < 400 && state.active; i++) {
      const res = stepBlackCutscene(state, 0.02);
      state = res.next;
      const view = buildBlackCutsceneHudView(state);
      if (res.soundCues && res.soundCues.length > 0) {
        assert.ok(view && state.phase === 'revealing', 'Sound cues only emit while revealing');
        for (const cue of res.soundCues) {
          // Exact real-time sync check: the letter MUST already be revealed & visible in HUD view
          assert.ok(
            cue.unitIndex < view.revealedCharCount,
            `Sound for char '${cue.token}' at ${cue.unitIndex} must never precede revealedCharCount (${view.revealedCharCount})`
          );
          assert.equal(view.charTokens[cue.unitIndex].revealed, true);
          assert.ok(view.charTokens[cue.unitIndex].alpha > 0.1, 'Emerging letter already has visible alpha');
          cues.push(cue);
        }
      }
      if (state.phase === 'waiting' && i > 350) {
        state = advanceBlackCutsceneInput(state);
      }
    }

    assert.equal(
      cues.length,
      expectedSpeakableLetters.length,
      `Expected 1 sound cue per speakable letter for opening (${lang}): expected ${expectedSpeakableLetters.length}, got ${cues.length}`
    );
    assert.deepEqual(
      cues.map((c) => c.token),
      expectedSpeakableLetters,
      'Cue letters match speakable letters in exact order (spaces and punctuation skipped)'
    );

    const minPitch = Math.min(...cues.map((c) => c.pitchMultiplier));
    const maxPitch = Math.max(...cues.map((c) => c.pitchMultiplier));
    assert.ok(minPitch >= 0.75 && maxPitch <= 1.25, 'Pitch stays within ±25% bounds');
    assert.ok(
      minPitch <= 0.85 && maxPitch >= 1.15,
      `Pitch variation spans expressive ~±18%..±25% retro range (got ${minPitch}..${maxPitch})`
    );
  }

  // 3. Multi-slide breath_revelation inserts silent pauses at periods and resets per-letter cues cleanly across slides
  let multi = startBlackCutscene('breath_revelation', 'pt-BR');
  let sawPauseZeroCueFrame = false;
  let slide0Cues = 0;
  const expectedSlide0Letters = Array.from(NARRATIVE_CUTSCENE_SCRIPTS.breath_revelation.slides[0].pt).filter((c) =>
    isSpeakableCutsceneToken(c)
  ).length;
  for (let i = 0; i < 400 && multi.phase !== 'waiting'; i++) {
    const res = stepBlackCutscene(multi, 0.02);
    multi = res.next;
    slide0Cues += res.soundCues?.length ?? 0;
    if (multi.pauseRemainingSec > 0 && (!res.soundCues || res.soundCues.length === 0)) {
      sawPauseZeroCueFrame = true;
    }
  }
  assert.equal(slide0Cues, expectedSlide0Letters, 'Slide 0 emits 1 cue per speakable letter');
  assert.equal(sawPauseZeroCueFrame, true, 'Sentence-ending period creates a silent breath pause');

  multi = advanceBlackCutsceneInput(multi); // waiting -> slide_gap
  assert.equal(multi.phase, 'slide_gap');
  let slide1Cues = 0;
  const expectedSlide1Letters = Array.from(NARRATIVE_CUTSCENE_SCRIPTS.breath_revelation.slides[1].pt).filter((c) =>
    isSpeakableCutsceneToken(c)
  ).length;
  for (let i = 0; i < 500 && multi.phase !== 'waiting'; i++) {
    const res = stepBlackCutscene(multi, 0.02);
    multi = res.next;
    slide1Cues += res.soundCues?.length ?? 0;
  }
  assert.equal(slide1Cues, expectedSlide1Letters, 'Slide 1 emits 1 cue per speakable letter');

  // Early skip during revealing stops remaining letters immediately
  let early = startBlackCutscene('mirror_1', 'pt-BR');
  for (let i = 0; i < 40; i++) {
    early = stepBlackCutscene(early, 0.04).next;
  }
  assert.equal(early.phase, 'revealing');
  early = advanceBlackCutsceneInput(early);
  assert.equal(early.phase, 'waiting');
  assert.equal(early.pauseRemainingSec, 0);
  const afterSkipStep = stepBlackCutscene(early, 0.04);
  assert.equal(afterSkipStep.soundCues?.length ?? 0, 0, 'Zero letter sounds emit after skipping');

  // 4. Char-mode cutscene (amanita_workshop) also fires 1 cue per speakable letter in exact visual sync
  let charState = startBlackCutscene('amanita_workshop', 'pt-BR');
  const charCues: string[] = [];
  const expectedAmanitaLetters = Array.from(NARRATIVE_CUTSCENE_SCRIPTS.amanita_workshop.slides[0].pt).filter((c) =>
    isSpeakableCutsceneToken(c)
  );
  for (let i = 0; i < 500 && charState.phase !== 'waiting'; i++) {
    const res = stepBlackCutscene(charState, 0.02);
    charState = res.next;
    const view = buildBlackCutsceneHudView(charState);
    if (res.soundCues && res.soundCues.length > 0) {
      for (const cue of res.soundCues) {
        assert.ok(view && cue.unitIndex < view.revealedCharCount);
        charCues.push(cue.token);
      }
    }
  }
  assert.deepEqual(charCues, expectedAmanitaLetters);

  // 5. Procedural Web Audio parameters & GameAudio safety (headless + mocked AudioContext)
  const pLow = computeNarrativeTypewriterTickParams({
    pitchMultiplier: 0.78,
    gainMultiplier: 0.92,
    pitchJitterRand: 0,
    gainJitterRand: 0,
  });
  const pHigh = computeNarrativeTypewriterTickParams({
    pitchMultiplier: 1.22,
    gainMultiplier: 1.08,
    pitchJitterRand: 1,
    gainJitterRand: 1,
  });
  assert.ok(pLow.pitchMultiplier >= 0.75 && pHigh.pitchMultiplier <= 1.25);
  assert.ok(pHigh.toneFreqStartHz > pLow.toneFreqStartHz * 1.4, 'Wide expressive pitch spread');
  assert.ok(pLow.toneLowpassHz >= 400 && pHigh.toneLowpassHz <= 760, 'Soft muffled lowpass filter');
  assert.ok(pLow.toneGain <= 0.032 && pLow.clickGain <= 0.04, 'Low comfortable per-letter volume');
  assert.ok(pLow.toneDurationSec <= 0.045 && pLow.clickDurationSec <= 0.02);

  // Headless safety without window/AudioContext
  const audio = new GameAudio();
  audio.unlock();
  audio.playNarrativeTypewriterTick({ pitchMultiplier: 0.84, gainMultiplier: 1.02 });
  audio.stopNarrativeTypewriterAudio();
  audio.setMuted(true);
  audio.playNarrativeTypewriterTick();
  audio.dispose();

  // Mock AudioContext verification: dual-layer synthesis, immediate ctx.currentTime start, mute respect, & fade-out stop
  let oscCount = 0;
  let bufferSourceCount = 0;
  let rampZeroCalls = 0;
  const startedAtTimes: number[] = [];
  const makeParam = (init = 1) => ({
    value: init,
    setValueAtTime: () => {},
    linearRampToValueAtTime: (val: number) => {
      if (val <= 0.001) rampZeroCalls += 1;
    },
    exponentialRampToValueAtTime: () => {},
    setTargetAtTime: () => {},
    cancelScheduledValues: () => {},
  });
  const makeNode = () => ({
    connect: () => {},
    disconnect: () => {},
    start: (when = 0) => {
      startedAtTimes.push(when);
    },
    stop: () => {},
    gain: makeParam(1),
    frequency: makeParam(230),
    Q: makeParam(1),
    type: 'square',
    buffer: null as unknown,
  });
  const mockCtx = {
    state: 'running',
    sampleRate: 44100,
    currentTime: 2.5,
    destination: {},
    resume: async () => {},
    close: async () => {},
    createGain: () => makeNode(),
    createOscillator: () => {
      oscCount += 1;
      return makeNode();
    },
    createBufferSource: () => {
      bufferSourceCount += 1;
      return makeNode();
    },
    createBiquadFilter: () => makeNode(),
    createBuffer: (_ch: number, len: number) => ({
      sampleRate: 44100,
      getChannelData: () => new Float32Array(len),
    }),
  };

  const audioMocked = new GameAudio();
  (audioMocked as unknown as { ctx: unknown }).ctx = mockCtx;
  audioMocked.playNarrativeTypewriterTick({ pitchMultiplier: 1.17, gainMultiplier: 0.97 });
  assert.equal(oscCount, 1, 'Creates 1 warm 8-bit oscillator layer per letter tick');
  assert.equal(bufferSourceCount, 1, 'Creates 1 muffled typewriter noise click layer per letter tick');
  assert.ok(
    startedAtTimes.every((t) => t === mockCtx.currentTime),
    'All audio nodes start immediately at real-time ctx.currentTime without ahead-of-time scheduling'
  );

  audioMocked.stopNarrativeTypewriterAudio();
  assert.ok(rampZeroCalls >= 1, 'stopNarrativeTypewriterAudio smoothly ramps gain down to silence');

  audioMocked.setMuted(true);
  audioMocked.playNarrativeTypewriterTick();
  assert.equal(oscCount, 1, 'Muted state prevents any typewriter sound synthesis');
  audioMocked.dispose();

  const overlaySrc = fs.readFileSync(
    fileURLToPath(new URL('../components/NarrativeCutsceneOverlay.tsx', import.meta.url)),
    'utf8'
  );
  assert.ok(overlaySrc.includes('revealedCharCount'));
  assert.ok(overlaySrc.includes('onStopAudioRef'));
});

test('Equipped raincoat and mushroom coat HUD badges share inline [V] Tirar layout beside the icon', () => {
  const hudSrc = fs.readFileSync(
    fileURLToPath(new URL('../components/GameHud.tsx', import.meta.url)),
    'utf8'
  );

  const rainStart = hudSrc.indexOf('{hud.hasRaincoat && hud.wearingRaincoat && (');
  const mushStart = hudSrc.indexOf('{hud.hasMushroomCoat && hud.wearingMushroomCoat && !hud.wearingRaincoat && (');
  assert.ok(rainStart !== -1 && mushStart !== -1);

  const rainBlock = hudSrc.slice(rainStart, mushStart);
  const mushBlock = hudSrc.slice(mushStart, mushStart + 1150);

  for (const [name, block] of [
    ['raincoat', rainBlock],
    ['mushroomCoat', mushBlock],
  ] as const) {
    assert.ok(block.includes('flex items-start gap-1.5'), `${name} anchors icon on left`);
    assert.ok(block.includes('shrink-0'), `${name} protects icon width from text overlap`);
    assert.ok(block.includes('min-w-0 leading-snug'), `${name} places label + [V] Tirar in shared inline text block`);
    assert.ok(block.includes('inline cursor-pointer whitespace-nowrap !p-0 align-baseline'), `${name} keeps [V] Tirar inline without detached bottom line`);
    assert.ok(!block.includes('flex-wrap items-center gap-x-2'), `${name} must not flex-wrap button onto detached bottom row`);
  }
});

test('Night exit sky title frames dragonfly + treetops regardless of exit direction and blends with forest mist behind trees', () => {
  // 1. Player exits cabin facing sideways/backwards; framing still centers title directly behind dragonfly
  const framing = computeSkyTitleFraming({
    playerX: 0,
    playerEyeY: 1.72,
    playerZ: 4.5,
    dragonflyX: 0,
    dragonflyY: 0.85,
    dragonflyZ: 14.4,
    fallbackYaw: 0.4,
    titleGroundY: 0,
  });

  // Direction from player (0, 4.5) through dragonfly (0, 14.4) points along +Z (yaw = PI)
  assert.ok(Math.abs(normalizeAngleRad(framing.targetYaw - Math.PI)) < 0.001);
  assert.ok(Math.abs(framing.titleX - 0) < 0.01);
  assert.ok(Math.abs(framing.titleZ - (4.5 + SKY_TITLE_DISTANCE)) < 0.01);
  assert.ok(framing.titleY >= 13.0 && framing.titleY <= 15.2);
  assert.ok(framing.targetPitch >= 0.18 && framing.targetPitch <= 0.32);

  // Shortest-angle normalization always picks <= PI magnitude turn
  assert.ok(Math.abs(normalizeAngleRad(Math.PI * 1.9)) < 0.4);
  assert.ok(Math.abs(normalizeAngleRad(-Math.PI * 1.9)) < 0.4);

  // 2. SkyTitleState carries framing targetYaw/targetPitch and releases lock during fade_out
  let sky = startSkyTitleCutscene({
    targetYaw: framing.targetYaw,
    targetPitch: framing.targetPitch,
  });
  assert.equal(sky.targetYaw, framing.targetYaw);
  assert.equal(sky.targetPitch, framing.targetPitch);
  assert.equal(sky.movementLocked, true);
  for (let i = 0; i < 30; i++) {
    sky = stepSkyTitleCutscene(sky, 0.1);
  }
  assert.equal(sky.phase, 'fade_out');
  assert.equal(sky.movementLocked, false);
  assert.equal(sky.targetYaw, framing.targetYaw);

  // 3. Engine wires camera yaw+pitch smoothing, far plane expansion, and depth-tested mist shader
  const engineSrc = fs.readFileSync(
    fileURLToPath(new URL('./engine.ts', import.meta.url)),
    'utf8'
  );
  assert.ok(engineSrc.includes('computeSkyTitleFraming({'));
  assert.ok(engineSrc.includes('normalizeAngleRad(this.skyTitleState.targetYaw - this.body.yaw)'));
  assert.ok(engineSrc.includes('SKY_TITLE_DISTANCE + 30'));
  assert.ok(engineSrc.includes("shader.fragmentShader.replace(\n        '#include <fog_fragment>'"));
  assert.ok(engineSrc.includes('depthTest: true'));
});

test('Day Complete modal removes Score/Best cards and renders full-width centered Deliveries card', () => {
  const modalsSrc = fs.readFileSync(
    fileURLToPath(new URL('../components/GameModals.tsx', import.meta.url)),
    'utf8'
  );
  const victoryBranchStart = modalsSrc.indexOf('{isVictory ? (');
  const nonVictoryStart = modalsSrc.indexOf(') : (', victoryBranchStart);
  assert.ok(victoryBranchStart !== -1 && nonVictoryStart !== -1);
  const victoryMetricsSlice = modalsSrc.slice(victoryBranchStart, nonVictoryStart);

  assert.ok(victoryMetricsSlice.includes('w-full'));
  assert.ok(victoryMetricsSlice.includes('{deliveredCount}'));
  assert.ok(victoryMetricsSlice.includes('Entregas'));
  assert.equal(victoryMetricsSlice.includes('Pontuação'), false);
  assert.equal(victoryMetricsSlice.includes('Recorde'), false);
  assert.equal(victoryMetricsSlice.includes('hud.score'), false);
  assert.equal(victoryMetricsSlice.includes('hud.bestScore'), false);
  assert.ok(modalsSrc.includes('Acordar na Tarde Seguinte'));
  assert.ok(modalsSrc.includes('Voltar ao Título'));
  assert.ok(modalsSrc.includes('lastTutorialDayRewardText'));
});

test('TitleScreen omits Recorde / Best pts indicator while preserving buttons, translations, and bestScore persistence', () => {
  const titleSrc = fs.readFileSync(
    fileURLToPath(new URL('../components/TitleScreen.tsx', import.meta.url)),
    'utf8'
  );
  const appSrc = fs.readFileSync(
    fileURLToPath(new URL('../App.tsx', import.meta.url)),
    'utf8'
  );
  const saveSrc = fs.readFileSync(
    fileURLToPath(new URL('./saveData.ts', import.meta.url)),
    'utf8'
  );

  assert.equal(titleSrc.includes('Recorde:'), false);
  assert.equal(titleSrc.includes('Best:'), false);
  assert.equal(titleSrc.includes('bestScore'), false);
  assert.equal(titleSrc.includes(' pts'), false);

  assert.ok(titleSrc.includes('Continuar (Dia'));
  assert.ok(titleSrc.includes('Novo Turno'));
  assert.ok(titleSrc.includes('Iniciar Turno'));
  assert.ok(titleSrc.includes('Start Shift'));
  assert.ok(titleSrc.includes('Difficulty'));
  assert.ok(titleSrc.includes('Dificuldade'));

  const titleUsageStart = appSrc.indexOf('<TitleScreen');
  const titleUsageEnd = appSrc.indexOf('/>', titleUsageStart);
  assert.ok(titleUsageStart !== -1 && titleUsageEnd !== -1);
  const titleUsageSlice = appSrc.slice(titleUsageStart, titleUsageEnd);
  assert.equal(titleUsageSlice.includes('bestScore'), false);

  assert.ok(saveSrc.includes('bestScore'));
});

test('F5 1st/3rd-person toggle, wheel zoom clamping, and third-person collider/ground/ceiling avoidance work cleanly', () => {
  assert.equal(toggleCameraPerspectiveMode('first_person'), 'third_person');
  assert.equal(toggleCameraPerspectiveMode('third_person'), 'first_person');

  let dist = THIRD_PERSON_DEFAULT_DIST;
  for (let i = 0; i < 20; i++) {
    dist = stepThirdPersonZoom(dist, -120);
  }
  assert.equal(dist, THIRD_PERSON_MIN_DIST, 'Scroll up clamps cleanly at minimum zoom distance');

  for (let i = 0; i < 30; i++) {
    dist = stepThirdPersonZoom(dist, 120);
  }
  assert.equal(dist, THIRD_PERSON_MAX_DIST, 'Scroll down clamps cleanly at maximum zoom distance');
  assert.equal(clampThirdPersonDistance(Number.NaN), THIRD_PERSON_DEFAULT_DIST);

  // Open field: camera sits behind player along +Z when yaw = 0
  const openPose = computeThirdPersonCameraPose({
    bodyX: 20,
    bodyY: 0,
    bodyZ: 20,
    pivotEyeY: 1.08,
    yaw: 0,
    pitch: 0,
    desiredDist: 3.5,
    colliders: [],
    floorSampler: () => 0,
    ceilingSampler: () => Infinity,
  });
  assert.equal(openPose.clipped, false);
  assert.ok(Math.abs(openPose.x - 20) < 0.01);
  assert.ok(Math.abs(openPose.z - 23.5) < 0.01);
  assert.ok(Math.abs(openPose.effectiveDist - 3.5) < 0.01);

  // Wall behind player stops camera before penetrating wall face
  const wallPose = computeThirdPersonCameraPose({
    bodyX: 0,
    bodyY: 0,
    bodyZ: 0,
    pivotEyeY: 1.08,
    yaw: 0,
    pitch: 0,
    desiredDist: 4.5,
    colliders: [{ minX: -3, maxX: 3, minZ: 1.8, maxZ: 2.3, minY: 0, maxY: 4.0 }],
    floorSampler: () => 0,
    ceilingSampler: () => Infinity,
  });
  assert.equal(wallPose.clipped, true);
  assert.ok(wallPose.z < 1.8, `Wall collision stops camera in front of wall (z=${wallPose.z.toFixed(3)})`);

  // Hinged cabin door OBB stops camera cleanly when closed
  const doorPose = computeThirdPersonCameraPose({
    bodyX: 0,
    bodyY: 0,
    bodyZ: 2.0,
    pivotEyeY: 1.08,
    yaw: 0,
    pitch: 0,
    desiredDist: 3.6,
    colliders: [
      {
        minX: -1,
        maxX: 1,
        minZ: 3.4,
        maxZ: 3.8,
        minY: 0,
        maxY: 3.2,
        obb: { centerX: 0, centerZ: 3.6, halfW: 0.7, halfD: 0.1, angleY: 0 },
      },
    ],
    floorSampler: () => 0,
    ceilingSampler: () => Infinity,
  });
  assert.equal(doorPose.clipped, true);
  assert.ok(doorPose.z < 3.5, `Hinged door OBB prevents camera clipping (z=${doorPose.z.toFixed(3)})`);

  // Looking up sharply clamps camera above ground floor; looking down stays under cabin ceiling
  const lowGroundPose = computeThirdPersonCameraPose({
    bodyX: 0,
    bodyY: 0,
    bodyZ: 0,
    pivotEyeY: 1.08,
    yaw: 0,
    pitch: 0.85,
    desiredDist: 4.0,
    colliders: [],
    floorSampler: () => 0,
    ceilingSampler: () => Infinity,
  });
  assert.ok(lowGroundPose.y >= 0.24, `Camera stays above floor surface (y=${lowGroundPose.y.toFixed(3)})`);

  const roofClampPose = computeThirdPersonCameraPose({
    bodyX: 0,
    bodyY: 0,
    bodyZ: 0,
    pivotEyeY: 1.08,
    yaw: 0,
    pitch: -0.9,
    desiredDist: 4.0,
    colliders: [],
    floorSampler: () => 0,
    ceilingSampler: () => 2.55,
  });
  assert.ok(roofClampPose.y <= 2.56, `Camera stays under cabin ceiling (y=${roofClampPose.y.toFixed(3)})`);
});

test('1st-person avatar visibility, upward hat reveal, 3D held item hand socket, and F5/mirror engine wiring work together', () => {
  const model = buildProtagonistModel();
  try {
    // 1. Default 3rd-person / mirror visibility shows full head, eyes, backpack, and hand socket
    model.setFirstPersonVisibility(false);
    model.setFirstPersonViewOffsets(false);
    assert.equal(model.headMesh.visible, true);
    assert.equal(model.eyeL.visible, true);
    assert.equal(model.eyeR.visible, true);
    assert.equal(model.neckMesh.visible, true);
    assert.equal(model.backpackGroup.visible, true);
    assert.equal(model.handItemSocket.visible, true);
    assert.equal(model.bodyRoot.position.z, 0);
    assert.equal(model.capGroup.position.y, PROTAGONIST_CAP_BASE_Y);

    // 2. First-person main Pass 1 hides head/eyes/neck/backpack/handSocket & keeps torso behind camera while lifting hat at neutral pitch
    model.setFirstPersonVisibility(true);
    assert.equal(model.headMesh.visible, false);
    assert.equal(model.eyeL.visible, false);
    assert.equal(model.eyeR.visible, false);
    assert.equal(model.neckMesh.visible, false);
    assert.equal(model.backpackGroup.visible, false);
    assert.equal(model.handItemSocket.visible, false);
    assert.equal(model.torsoGroup.visible, true);
    assert.equal(model.capGroup.visible, true);

    const neutralOffsets = computeFirstPersonAvatarOffsets(0);
    const lookUpOffsets = computeFirstPersonAvatarOffsets(0.85);
    assert.ok(neutralOffsets.bodyBackOffsetZ > 0.1, 'Body shifts slightly back so looking down never clips torso');
    assert.ok(lookUpOffsets.capLiftY >= neutralOffsets.capLiftY, 'Hat stays lifted above camera eye line when looking up');
    assert.ok(lookUpOffsets.capBackOffsetZ > neutralOffsets.capBackOffsetZ, 'Hat shifts gently back when looking up so it never covers center viewport');
    assert.ok(lookUpOffsets.capPitchOffsetX > 0.4, 'Hat brim tilts upward cleanly with positive look pitch');
    model.setFirstPersonViewOffsets(true, 0.85);
    assert.ok(Math.abs(model.capGroup.position.y - (PROTAGONIST_CAP_BASE_Y + lookUpOffsets.capLiftY)) < 1e-4);
    assert.ok(Math.abs(model.capGroup.rotation.x - lookUpOffsets.capPitchOffsetX) < 1e-4);

    // 3. Hand-held 3D item rig supports every carried/equipped item + open bucket water surface + arm poses
    const itemKinds = [
      'parcel_box',
      'potion',
      'empty_flask',
      'ingredient',
      'watering_can',
      'water_bucket',
      'polaroid_film',
      'bestiary',
      'recipe_book',
      'polaroid_camera',
    ] as const;

    for (const kind of itemKinds) {
      model.syncHeldItem({
        kind,
        potionId: kind === 'potion' ? 'elixir_orvalho' : null,
        ingredientId: kind === 'ingredient' ? 'flor_orvalho' : null,
        waterBucketHasWater: kind === 'water_bucket',
        wateringCanWater: 3,
      });
      assert.equal(model.getVisibleHeldItemKind(), kind);
      const bucketWater = model.handItemSocket.getObjectByName('protagonist_held_bucket_water');
      assert.ok(bucketWater, 'Water bucket mesh defines internal water plane');
      assert.equal(bucketWater.visible, kind === 'water_bucket');
    }

    // Dual-arm crate pose vs empty idle pose vs mounted dragonfly pose
    const idlePose = evaluateProtagonistPose({
      elapsed: 0,
      walkDistance: 0,
      horizontalSpeed: 0,
      sprinting: false,
      crouching: false,
      heldItem: 'none',
    });
    const cratePose = evaluateProtagonistPose({
      elapsed: 0,
      walkDistance: 0,
      horizontalSpeed: 0,
      sprinting: false,
      crouching: false,
      heldItem: 'parcel_box',
    });
    const mountedPose = evaluateProtagonistPose({
      elapsed: 0,
      walkDistance: 0,
      horizontalSpeed: 3,
      sprinting: false,
      crouching: false,
      mounted: true,
    });
    assert.ok(cratePose.armLRotX > idlePose.armLRotX + 0.5 && cratePose.armRRotX > idlePose.armRRotX + 0.5);
    assert.ok(mountedPose.legSpreadZ > 0.25 && mountedPose.kneeLRotX < -0.5);

    // 4. Engine & Viewmodel integration checks
    const engineSrc = fs.readFileSync(fileURLToPath(new URL('./engine.ts', import.meta.url)), 'utf8');
    const vmSrc = fs.readFileSync(fileURLToPath(new URL('./viewmodel.ts', import.meta.url)), 'utf8');
    assert.ok(engineSrc.includes("matchesKeybind(code, this.keybinds, 'toggleCamera')"));
    assert.ok(engineSrc.includes('toggleCameraPerspectiveMode(this.cameraMode)'));
    assert.ok(engineSrc.includes('stepThirdPersonZoom(this.thirdPersonTargetDist, e.deltaY)'));
    assert.ok(engineSrc.includes('computeThirdPersonCameraPose('));
    assert.ok(engineSrc.includes('!thirdPersonNow &&'));
    assert.ok(engineSrc.includes('this.protagonist.syncHeldItem(mirrorHeldState)'));
    assert.ok(vmSrc.includes('hideCoatLapels = false'));
    assert.ok(vmSrc.includes('wearingRaincoat && !hideCoatLapels'));
  } finally {
    model.dispose();
  }
});

test('P2P Co-op helpers validate packets, generate short room codes, interpolate smoothly, and use distinct peer gem colors', () => {
  // 1. Short unambiguous room code generation & normalization
  const code = generateCoopRoomCode(() => 0.42);
  assert.equal(code.length, COOP_ROOM_CODE_LENGTH);
  assert.match(code, /^[A-HJ-NP-Z2-9]+$/);
  assert.equal(normalizeCoopRoomCode('  a7-k9 p2!! '), 'A7K9P2');
  assert.equal(normalizeCoopRoomCode('1234567890abcd'), '12345678');
  assert.equal(roomCodeToPeerId('ab-12cd'), `${COOP_PEER_ID_PREFIX}AB12CD`);
  assert.ok(COOP_SEND_INTERVAL_SEC >= 1 / 20 && COOP_SEND_INTERVAL_SEC <= 1 / 15);
  assert.ok(PEERJS_CDN_URL.startsWith('https://') && PEERJS_CDN_URL.includes('peerjs'));

  // 2. Packet sanitization rejects malformed payloads and clamps/whitelists fields
  assert.equal(sanitizeRemotePlayerPacket(null), null);
  assert.equal(sanitizeRemotePlayerPacket({ v: 2, x: 0, y: 0, z: 0, yaw: 0 }), null);
  assert.equal(sanitizeRemotePlayerPacket({ v: 1, x: Number.NaN, y: 0, z: 0, yaw: 0 }), null);

  const sanitized = sanitizeRemotePlayerPacket({
    v: 1,
    x: 99999,
    y: -999,
    z: 12.5,
    yaw: Math.PI,
    headPitch: 4.5,
    raincoat: true,
    mushroomCoat: false,
    heldItem: 'invalid_exploit_item',
    potionId: 'fake_potion',
    ingredientId: 'flor_orvalho',
    bucketWater: true,
    canWater: 250,
    walkDist: 10,
    speed: -5,
    sprint: true,
    crouch: false,
    crouchAmt: 3,
    grounded: true,
    vy: 200,
    mounted: true,
  });
  assert.ok(sanitized);
  assert.equal(sanitized.x, 4096);
  assert.equal(sanitized.y, -256);
  assert.equal(sanitized.z, 12.5);
  assert.equal(sanitized.headPitch, 1.55);
  assert.equal(sanitized.heldItem, 'none');
  assert.equal(sanitized.potionId, null);
  assert.equal(sanitized.ingredientId, 'flor_orvalho');
  assert.equal(sanitized.canWater, 100);
  assert.equal(sanitized.speed, 0);
  assert.equal(sanitized.crouchAmt, 1);
  assert.equal(sanitized.vy, 80);
  assert.equal(sanitized.raincoat, true);
  assert.equal(sanitized.mounted, true);

  // 3. Smooth interpolation with shortest-angle wrap and teleport snap
  assert.ok(Math.abs(lerpAngleRad(Math.PI - 0.1, -Math.PI + 0.1, 0.5)) > 3.0);
  const current: CoopPlayerStatePacket = {
    v: 1,
    x: 0,
    y: 0,
    z: 0,
    yaw: Math.PI - 0.1,
    headPitch: 0,
    raincoat: false,
    mushroomCoat: false,
    heldItem: 'none',
    potionId: null,
    ingredientId: null,
    bucketWater: false,
    canWater: 0,
    walkDist: 0,
    speed: 0,
    sprint: false,
    crouch: false,
    crouchAmt: 0,
    grounded: true,
    vy: 0,
    mounted: false,
  };
  const target: CoopPlayerStatePacket = {
    ...current,
    x: 4,
    z: -2,
    yaw: -Math.PI + 0.1,
    headPitch: 0.4,
    raincoat: true,
    heldItem: 'parcel_box',
  };
  const turnDelta = lerpRemotePlayerState(current, target, 0.05);
  assert.ok(current.x > 0 && current.x < 4);
  assert.ok(current.z < 0 && current.z > -2);
  assert.ok(turnDelta > 0 && turnDelta < 0.3, 'Yaw interpolates across shortest path');
  assert.equal(current.raincoat, true);
  assert.equal(current.heldItem, 'parcel_box');

  const farTarget: CoopPlayerStatePacket = { ...target, x: 100, z: 100 };
  lerpRemotePlayerState(current, farTarget, 0.016);
  assert.equal(current.x, 100);
  assert.equal(current.z, 100);

  // 4. Player 2 subtle color distinction on hat gem
  const p1Gem = computeHatGemGlowProfile({ nightFactor: 0.8, fogFactor: 0, inDenseMist: false, elapsed: 1 }, 'default');
  const p2Gem = computeHatGemGlowProfile({ nightFactor: 0.8, fogFactor: 0, inDenseMist: false, elapsed: 1 }, 'coop_peer');
  assert.notEqual(p1Gem.gemColorHex, p2Gem.gemColorHex);
  assert.notEqual(p1Gem.emissiveHex, p2Gem.emissiveHex);

  // 5. Integration invariants (no custom backend, lazy peer spawn, clean disconnect, discrete UI)
  const coopSrc = fs.readFileSync(fileURLToPath(new URL('./coopP2P.ts', import.meta.url)), 'utf8');
  const engineSrc = fs.readFileSync(fileURLToPath(new URL('./engine.ts', import.meta.url)), 'utf8');
  const titleSrc = fs.readFileSync(fileURLToPath(new URL('../components/TitleScreen.tsx', import.meta.url)), 'utf8');
  const modalsSrc = fs.readFileSync(fileURLToPath(new URL('../components/GameModals.tsx', import.meta.url)), 'utf8');
  const coopModalSrc = fs.readFileSync(fileURLToPath(new URL('../components/CoopModal.tsx', import.meta.url)), 'utf8');
  assert.ok(!coopSrc.includes('fetch('), 'Co-op uses P2P WebRTC via PeerJS CDN with no custom backend fetch');
  assert.ok(engineSrc.includes("buildProtagonistModel(this.materials, 'coop_peer')"));
  assert.ok(engineSrc.includes('this.removeRemoteProtagonistFromScene()'));
  assert.ok(engineSrc.includes('this.coopManager?.dispose()'));
  assert.ok(titleSrc.includes('CO-OP ONLINE'));
  assert.ok(modalsSrc.includes('Co-op Online'));
  assert.ok(coopModalSrc.includes('Criar Sala') && coopModalSrc.includes('Entrar na Sala'));
});

test('Multiplayer mirror customization palettes, in-place 3D color reuse, PeerJS appearance sync, and UI gating work cleanly', () => {
  // 1. Palettes & sanitization
  assert.equal(HAT_COLOR_PRESETS.length, 8);
  assert.equal(BODY_COLOR_PRESETS.length, 8);
  assert.equal(new Set(HAT_COLOR_PRESETS.map((p) => p.id)).size, 8);
  assert.equal(new Set(BODY_COLOR_PRESETS.map((p) => p.id)).size, 8);
  assert.equal(isValidHatColorId('mist_blue'), true);
  assert.equal(isValidHatColorId('invalid'), false);
  assert.equal(isValidBodyColorId('pine'), true);
  assert.equal(isValidBodyColorId('invalid'), false);

  assert.equal(sanitizePlayerAppearance(null), null);
  assert.equal(sanitizePlayerAppearance({ hatColor: 'bad', bodyColor: 'bad' }), null);
  assert.deepEqual(sanitizePlayerAppearance({ hatColor: 'amber', bodyColor: 'midnight' }), {
    hatColor: 'amber',
    bodyColor: 'midnight',
  });
  assert.deepEqual(sanitizePlayerAppearance({ hatColor: 'wine', bodyColor: 'bad' }), {
    hatColor: 'wine',
    bodyColor: DEFAULT_BODY_COLOR_ID,
  });

  // 2. PeerJS appearance packet sanitizer & state packet optional whitelist
  assert.equal(sanitizeRemoteAppearancePacket({ v: 1, type: 'other', hatColor: 'amber', bodyColor: 'pine' }), null);
  assert.equal(sanitizeRemoteAppearancePacket({ v: 1, type: 'appearance', hatColor: 'bad', bodyColor: 'pine' }), null);
  assert.deepEqual(
    sanitizeRemoteAppearancePacket({ v: 1, type: 'appearance', hatColor: 'moss_green', bodyColor: 'espresso' }),
    { hatColor: 'moss_green', bodyColor: 'espresso' }
  );
  const pktWithValidColors = sanitizeRemotePlayerPacket({
    v: 1,
    x: 1,
    y: 2,
    z: 3,
    yaw: 0,
    hatColor: 'purple',
    bodyColor: 'slate',
  });
  assert.equal(pktWithValidColors?.hatColor, 'purple');
  assert.equal(pktWithValidColors?.bodyColor, 'slate');
  const pktWithBadColors = sanitizeRemotePlayerPacket({
    v: 1,
    x: 1,
    y: 2,
    z: 3,
    yaw: 0,
    hatColor: 'hack',
    bodyColor: 'hack',
  });
  assert.equal(pktWithBadColors?.hatColor, undefined);
  assert.equal(pktWithBadColors?.bodyColor, undefined);

  // 3. In-place material/geometry/buffer reuse on real ProtagonistModel
  const model = buildProtagonistModel(undefined, 'coop_peer');
  try {
    const torsoMesh = model.group.getObjectByName('protagonist_torso_mesh') as unknown as {
      geometry: { attributes: { color: { array: Float32Array } } };
      material: unknown;
    };
    const origGeoRef = torsoMesh.geometry;
    const origMatRef = torsoMesh.material;
    const origColors = new Float32Array(torsoMesh.geometry.attributes.color.array);

    model.applyAppearance({ hatColor: 'mist_blue', bodyColor: 'pine' });
    assert.deepEqual(model.getAppearance(), { hatColor: 'mist_blue', bodyColor: 'pine' });
    assert.equal(torsoMesh.geometry, origGeoRef, 'Reuses geometry instance on color change');
    assert.equal(torsoMesh.material, origMatRef, 'Reuses material instance on color change');

    const pineColors = torsoMesh.geometry.attributes.color.array;
    let maxDiff = 0;
    for (let i = 0; i < origColors.length; i++) {
      maxDiff = Math.max(maxDiff, Math.abs(pineColors[i] - origColors[i]));
    }
    assert.ok(maxDiff > 0.01, 'Body vertex colors visually change for pine preset');

    model.applyAppearance({ hatColor: DEFAULT_HAT_COLOR_ID, bodyColor: DEFAULT_BODY_COLOR_ID });
    const restored = torsoMesh.geometry.attributes.color.array;
    let restoreDiff = 0;
    for (let i = 0; i < origColors.length; i++) {
      restoreDiff = Math.max(restoreDiff, Math.abs(restored[i] - origColors[i]));
    }
    assert.ok(restoreDiff < 1e-6, 'Restoring plum restores exact original vertex colors');
  } finally {
    model.dispose();
  }

  // 4. Multiplayer-only mirror panel & sync wiring invariants
  const engineSrc = fs.readFileSync(fileURLToPath(new URL('./engine.ts', import.meta.url)), 'utf8');
  const appSrc = fs.readFileSync(fileURLToPath(new URL('../App.tsx', import.meta.url)), 'utf8');
  const panelSrc = fs.readFileSync(fileURLToPath(new URL('../components/MirrorAppearancePanel.tsx', import.meta.url)), 'utf8');
  assert.ok(engineSrc.includes('this.coopManager?.sendAppearance(this.playerAppearance)'));
  assert.ok(engineSrc.includes('onRemoteAppearance:'));
  assert.ok(engineSrc.includes('setPlayerHatColor(') && engineSrc.includes('setPlayerBodyColor('));
  assert.ok(appSrc.includes('MirrorAppearancePanel') && appSrc.includes("hud.coop?.phase === 'connected'"));
  assert.ok(!panelSrc.includes('style={'), 'MirrorAppearancePanel uses Tailwind classes without inline styles');
});

test('Co-op exclusive props: Giant Frog mount, bunk bed, frog plushie, frog keychain charm, and PeerJS mount sync', async () => {
  const {
    canPlayerUseMount,
    computeGiantFrogAnimPose,
    isCoopWorldModeActive,
  } = await import('./coopPropsBuilder');
  const { sanitizeRemotePlayerPacket, lerpRemotePlayerState } = await import('./coopP2P');

  // 1. Co-op world mode gating
  assert.equal(isCoopWorldModeActive('idle'), false);
  assert.equal(isCoopWorldModeActive('loading'), false);
  assert.equal(isCoopWorldModeActive('error'), false);
  assert.equal(isCoopWorldModeActive('hosting'), true);
  assert.equal(isCoopWorldModeActive('connecting'), true);
  assert.equal(isCoopWorldModeActive('connected'), true);

  // 2. Free-use mount rule (blocks only the mount currently ridden by the peer)
  assert.equal(canPlayerUseMount('dragonfly', 'none'), true);
  assert.equal(canPlayerUseMount('giant_frog', 'none'), true);
  assert.equal(canPlayerUseMount('dragonfly', 'giant_frog'), true);
  assert.equal(canPlayerUseMount('giant_frog', 'dragonfly'), true);
  assert.equal(canPlayerUseMount('dragonfly', 'dragonfly'), false);
  assert.equal(canPlayerUseMount('giant_frog', 'giant_frog'), false);

  // 3. Giant Frog idle vs moving vs airborne animation poses
  const idleA = computeGiantFrogAnimPose(0.2, 0, 0, false, false, 0);
  const idleB = computeGiantFrogAnimPose(1.1, 0, 0, false, false, 0);
  assert.ok(Math.abs(idleA.throatScale - idleB.throatScale) > 0.01, 'Idle throat sac breathes');
  const hop = computeGiantFrogAnimPose(1.0, 1.1, 10, true, false, 0);
  assert.ok(hop.bodyBobY > 0.05, 'Moving frog hops');
  const leapUp = computeGiantFrogAnimPose(1.0, 2.0, 10, true, true, 9.0);
  assert.ok(leapUp.hindHipRotX > 0.8, 'Airborne frog extends hind legs');

  // 4. PeerJS mount packet sanitization + smoothing
  const sanitizedFrog = sanitizeRemotePlayerPacket({
    v: 1,
    x: 10,
    y: 2,
    z: 3,
    yaw: 0.5,
    mounted: true,
    mountKind: 'giant_frog',
    mountX: 99999,
    mountY: -500,
    mountZ: 12.5,
    mountYaw: 1.2,
  });
  assert.equal(sanitizedFrog?.mountKind, 'giant_frog');
  assert.equal(sanitizedFrog?.mountX, 4096);
  assert.equal(sanitizedFrog?.mountY, -256);
  assert.equal(sanitizedFrog?.mountZ, 12.5);

  const sanitizedBadMount = sanitizeRemotePlayerPacket({
    v: 1,
    x: 1,
    y: 0,
    z: 2,
    yaw: 0,
    mounted: false,
    mountKind: 'dragon_boss',
  });
  assert.equal(sanitizedBadMount?.mountKind, 'none');

  const curr = sanitizeRemotePlayerPacket({
    v: 1,
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    mounted: true,
    mountKind: 'giant_frog',
    mountX: 0,
    mountY: 0,
    mountZ: 0,
    mountYaw: 0,
  })!;
  const target = { ...curr, mountX: 4, mountZ: 6, mountYaw: 1.0 };
  lerpRemotePlayerState(curr, target, 0.05);
  assert.ok((curr.mountX ?? 0) > 0 && (curr.mountX ?? 0) < 4, 'Mount position smoothly interpolates');

  // 5. Source invariants: static merge skips co-op bunk bed & frog charm, world toggles visibility
  const decorSrc = fs.readFileSync(fileURLToPath(new URL('./cabinDecorBuilder.ts', import.meta.url)), 'utf8');
  const worldSrc = fs.readFileSync(fileURLToPath(new URL('./worldBuilder.ts', import.meta.url)), 'utf8');
  const engineSrc = fs.readFileSync(fileURLToPath(new URL('./engine.ts', import.meta.url)), 'utf8');
  assert.ok(decorSrc.includes('decorSkipObjects.add(coopBunkBed.bunkGroup)'));
  assert.ok(decorSrc.includes('decorSkipObjects.add(frogCharm.charmGroup)'));
  assert.ok(decorSrc.includes('keychainPivot.add(frogCharm.charmCord, frogCharm.charmGroup)'));
  assert.ok(worldSrc.includes('giantFrog.group.visible = false'));
  assert.ok(worldSrc.includes('cabinDecor.setCoopBunkBedVisible(active)'));
  assert.ok(engineSrc.includes('this.world.setCoopWorldActive(coopActive)'));
  assert.ok(engineSrc.includes('this.syncCoopBunkColliders(coopActive)'));
  assert.ok(engineSrc.includes("case 'giant_frog':") && engineSrc.includes("case 'frog_plush':"));
});

test('Co-op full sync (time/weather/actions/wake bunks), Giant Frog elevated camera, and climbable bunk ladder physics', async () => {
  const {
    COOP_BUNK_COLLIDERS,
    GIANT_FROG_FIRST_PERSON_EYE_HEIGHT,
    GIANT_FROG_THIRD_PERSON_EXTRA_DIST,
    UPPER_BUNK_WALKABLE_TOP_Y,
    stepBunkLadderClimb,
  } = await import('./coopPropsBuilder');
  const {
    sanitizeRemoteActionEventPacket,
    sanitizeRemoteWorldSyncPacket,
    sanitizeRemotePlayerPacket,
  } = await import('./coopP2P');
  const { evaluateWakeCutscenePose, getWakeStandPos } = await import('./wakeCutscene');

  // 1. World sync packet sanitization (day, hourFloat, weather, door, lamp)
  const worldPkt = sanitizeRemoteWorldSyncPacket({
    v: 1,
    type: 'world_sync',
    day: 4.9,
    hourFloat: 26.5,
    weather: 'heavy_snow',
    rainIntensity: 1.5,
    snowIntensity: 0.85,
    doorOpen: true,
    lampOn: false,
    reason: 'advance_day',
  });
  assert.equal(worldPkt?.day, 4);
  assert.equal(worldPkt?.hourFloat, 2.5);
  assert.equal(worldPkt?.weather, 'heavy_snow');
  assert.equal(worldPkt?.rainIntensity, 1);
  assert.equal(worldPkt?.snowIntensity, 0.85);
  assert.equal(worldPkt?.doorOpen, true);
  assert.equal(worldPkt?.lampOn, false);
  assert.equal(worldPkt?.reason, 'advance_day');
  assert.equal(sanitizeRemoteWorldSyncPacket({ v: 1, type: 'world_sync', day: NaN, hourFloat: 12 }), null);

  // 2. Action event packet sanitization
  const actionPkt = sanitizeRemoteActionEventPacket({
    v: 1,
    type: 'action',
    action: 'squeeze_frog_plush',
  });
  assert.equal(actionPkt?.action, 'squeeze_frog_plush');
  assert.equal(
    sanitizeRemoteActionEventPacket({ v: 1, type: 'action', action: 'invalid_exploit' }),
    null
  );

  // 3. Player state flags (backpackOpen / mirrorOpen / sleeping)
  const playerFlags = sanitizeRemotePlayerPacket({
    v: 1,
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    backpackOpen: true,
    mirrorOpen: true,
    sleeping: true,
  });
  assert.equal(playerFlags?.backpackOpen, true);
  assert.equal(playerFlags?.mirrorOpen, true);
  assert.equal(playerFlags?.sleeping, true);

  // 4. Separate wake-up cutscene bunk beds (host = lower, guest = upper)
  const lowerPose = evaluateWakeCutscenePose(0, 'lower');
  const upperPose = evaluateWakeCutscenePose(0, 'upper');
  assert.ok(upperPose.cameraPos.y > lowerPose.cameraPos.y + 1.0, 'Upper bunk wake camera starts on top bed');
  const lowerStand = getWakeStandPos('lower');
  const upperStand = getWakeStandPos('upper');
  assert.ok((upperStand.y ?? 0) >= UPPER_BUNK_WALKABLE_TOP_Y - 0.01);
  assert.ok(Math.hypot(upperStand.x - lowerStand.x, upperStand.z - lowerStand.z) > 0.8, 'Host and guest wake without overlapping');

  // 5. Giant Frog elevated camera constants
  assert.ok(GIANT_FROG_FIRST_PERSON_EYE_HEIGHT > 2.2, 'Giant Frog 1P camera clears head/eyes');
  assert.ok(GIANT_FROG_THIRD_PERSON_EXTRA_DIST > 1.2, 'Giant Frog 3P camera pulls back comfortably');

  // 6. Solid upper bunk floor collider & smooth vertical ladder climb
  const upperFloorCol = COOP_BUNK_COLLIDERS.find((c) => c.walkableTopY === UPPER_BUNK_WALKABLE_TOP_Y);
  assert.ok(upperFloorCol, 'Upper bunk has a solid walkableTopY collider');

  const body = {
    x: -1.5,
    y: 0.2,
    z: 1.55,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: Math.PI / 2, // facing -X straight into the ladder!
    pitch: 0,
    grounded: true,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    walkDistance: 0,
    isMounted: false,
  };
  let climbed = false;
  for (let i = 0; i < 40; i++) {
    climbed =
      stepBunkLadderClimb(body, { forward: 1, strafe: 0, ascend: 0, crouching: false, jumpHeld: false }, 0.05) ||
      climbed;
  }
  assert.ok(climbed, 'Pressing forward into ladder activates vertical climb');
  assert.ok(body.y >= UPPER_BUNK_WALKABLE_TOP_Y - 0.05, 'Climbing ladder raises player smoothly onto upper bunk level');
});

test('Natural mount pose + continuous reins, higher sky title, clamped mirror panel, and co-op photo gallery relocation', async () => {
  const { evaluateProtagonistPose } = await import('./protagonistBuilder');
  const { GIANT_FROG_RIDER_SEAT_Y_OFFSET } = await import('./coopPropsBuilder');
  const { SKY_TITLE_HEIGHT_Y } = await import('./narrativeCutscenes');

  // 1. Seated riding poses for both dragonfly and giant frog
  const dfPose = evaluateProtagonistPose({
    elapsed: 1,
    walkDistance: 2,
    horizontalSpeed: 5,
    sprinting: false,
    crouching: false,
    mounted: true,
    mountKind: 'dragonfly',
  });
  const frogPose = evaluateProtagonistPose({
    elapsed: 1,
    walkDistance: 2,
    horizontalSpeed: 5,
    sprinting: false,
    crouching: false,
    mounted: true,
    mountKind: 'giant_frog',
  });
  assert.ok(dfPose.legLRotX >= 0.9 && dfPose.kneeLRotX <= -1.15, 'Dragonfly rider has bent seated legs');
  assert.ok(frogPose.legSpreadZ > dfPose.legSpreadZ, 'Giant Frog rider straddles wider around broad cushion');
  assert.ok(dfPose.armLRotX >= 0.72 && dfPose.elbowLRotX >= 0.5, 'Rider reaches arms forward to hold reins');
  assert.ok(GIANT_FROG_RIDER_SEAT_Y_OFFSET >= 1.25, 'Rider sits flush atop red frog cushion instead of inside torso');

  // 2. Higher sky title above main canopy
  assert.ok(SKY_TITLE_HEIGHT_Y >= 13.0, 'Sky title sits higher above treetops');

  // 3. MirrorAppearancePanel clamped strictly within viewport without inline styles
  const panelSrc = fs.readFileSync(
    fileURLToPath(new URL('../components/MirrorAppearancePanel.tsx', import.meta.url)),
    'utf8'
  );
  assert.ok(panelSrc.includes('max-h-full') && panelSrc.includes('overflow-y-auto'));
  assert.ok(panelSrc.includes('max-w-[calc(100vw-1.5rem)]'));
  assert.ok(!panelSrc.includes('style={'));

  // 4. Co-op photo gallery skipped from static merge & relocated to East wall when bunk active
  const decorSrc = fs.readFileSync(
    fileURLToPath(new URL('./cabinDecorBuilder.ts', import.meta.url)),
    'utf8'
  );
  const engineSrc = fs.readFileSync(
    fileURLToPath(new URL('./engine.ts', import.meta.url)),
    'utf8'
  );
  assert.ok(decorSrc.includes('decorSkipObjects.add(photoGalleryGroup);'));
  assert.ok(decorSrc.includes('syncPhotoGalleryCoopPlacement(active);'));
  assert.ok(decorSrc.includes('photoGalleryGroup.position.set(3.185, 2.36, 1.56);'));
  assert.ok(engineSrc.includes('this.updateMountedReins();'));
  assert.ok(engineSrc.includes('this.world.giantFrog.reinAnchorL'));
});

test('co-op economy sync, chat/ping/give sanitizers, radio signal/dead zones, and overlay HUD wiring', () => {
  // 1. Radio towers & dead zones
  assert.equal(computeRadioSignalAt(0, 0), 1, 'Cabin has full radio signal');
  assert.equal(computeRadioSignalAt(-340, 360), 1, 'Town A has full radio signal');
  assert.equal(computeRadioSignalAt(355, 375), 1, 'Town B has full radio signal');
  assert.equal(computeRadioSignalAt(12, 485), 1, 'Town C has full radio signal');
  assert.equal(computeRadioSignalAt(150, 180), 0, 'Deep forest mid-map is a radio dead zone');

  // 2. Proximity attenuation & dead-zone voice cutoff
  const closeLink = computeCoopRadioLink(0, 0, 5, 0);
  const farLink = computeCoopRadioLink(0, 0, 50, 0);
  const deadZoneLink = computeCoopRadioLink(150, 180, 0, 0);
  const faceToFaceForestLink = computeCoopRadioLink(150, 180, 155, 180);
  assert.ok(closeLink.voiceGain > farLink.voiceGain, 'Voice attenuates with distance');
  assert.equal(closeLink.state, 'strong');
  assert.equal(deadZoneLink.state, 'no_signal');
  assert.equal(deadZoneLink.voiceGain, 0, 'Dead zone mutes radio voice completely');
  assert.equal(faceToFaceForestLink.state, 'strong', 'Standing side-by-side allows direct voice');

  // 3. Chat sanitization (control chars stripped, length capped at COOP_CHAT_MAX_LENGTH)
  const dirty = `  Olá\u0000\u0007 mundo!  ${'a'.repeat(120)}`;
  const cleaned = sanitizeCoopChatText(dirty);
  assert.ok(!cleaned.includes('\u0000') && !cleaned.includes('\u0007'));
  assert.equal(cleaned.length, COOP_CHAT_MAX_LENGTH);
  assert.ok(sanitizeRemoteChatPacket({ v: 1, type: 'chat', text: 'Oi!' })?.text === 'Oi!');
  assert.equal(sanitizeRemoteChatPacket({ v: 1, type: 'chat', text: '   ' }), null);

  // 4. Ping & Give-Item sanitizers
  const ping = sanitizeRemotePingPacket({ v: 1, type: 'ping', x: 10, y: 2, z: -15 });
  assert.deepEqual(ping, { v: 1, type: 'ping', x: 10, y: 2, z: -15 });
  assert.equal(sanitizeRemotePingPacket({ v: 1, type: 'ping', x: NaN, y: 0, z: 0 }), null);
  assert.equal(
    sanitizeRemoteGiveItemPacket({ v: 1, type: 'give_item', kind: 'ingredient', ingredientId: 'invalid_x' }),
    null
  );
  const validGive = sanitizeRemoteGiveItemPacket({
    v: 1,
    type: 'give_item',
    kind: 'potion',
    potionId: 'elixir_orvalho',
  });
  assert.deepEqual(validGive, { v: 1, type: 'give_item', kind: 'potion', potionId: 'elixir_orvalho' });

  // 5. Economy sync uses real TownId keys (mushroom_skylight, mirror_bridge, willow_root)
  const econ = sanitizeRemoteEconomySyncPacket({
    v: 1,
    type: 'economy_sync',
    barkCoins: 245.9,
    score: 1200,
    completedDeliveriesCount: 5,
    dayDeliveriesCount: 2,
    nextOrderSequence: 8,
    deliveries: [],
    activeContractOrderId: null,
    activeContractOrderIds: [],
    orderHistory: [],
    townReputation: { mushroom_skylight: 12, mirror_bridge: 7, willow_root: 3 },
    reason: 'delivery',
  });
  assert.ok(econ !== null);
  assert.equal(econ.barkCoins, 245);
  assert.deepEqual(econ.townReputation, {
    mushroom_skylight: 12,
    mirror_bridge: 7,
    willow_root: 3,
  });

  // 6. Structural invariants: session guard in conn.on('data'), CoopOverlayHud mounted, radio prop synced
  const coopSrc = fs.readFileSync(fileURLToPath(new URL('./coopP2P.ts', import.meta.url)), 'utf8');
  assert.ok(
    coopSrc.includes("conn.on('data', (raw: unknown) => {\n      if (this.disposed || this.sessionSeq !== seq || this.conn !== conn) return;"),
    'conn.on(data) guards against stale connections'
  );
  const appSrc = fs.readFileSync(fileURLToPath(new URL('../App.tsx', import.meta.url)), 'utf8');
  assert.ok(appSrc.includes('<CoopOverlayHud'), 'CoopOverlayHud is mounted in App.tsx');
  const decorSrc = fs.readFileSync(fileURLToPath(new URL('./cabinDecorBuilder.ts', import.meta.url)), 'utf8');
  const worldSrc = fs.readFileSync(fileURLToPath(new URL('./worldBuilder.ts', import.meta.url)), 'utf8');
  assert.ok(decorSrc.includes('syncCoopRadioDeskProp'), 'cabinDecorBuilder exposes syncCoopRadioDeskProp');
  assert.ok(worldSrc.includes('syncCoopRadioDeskProp'), 'worldBuilder exposes syncCoopRadioDeskProp');
});

test('keybinds, mobile layout, and uiScale modules support defaults, conflict resolution, clamping, and dynamic HUD labels', async () => {
  const {
    applyKeybindChange,
    DEFAULT_KEYBINDS,
    findKeybindConflict,
    formatKeybindLabel,
    getDefaultKeybinds,
    rewritePromptKeyHint,
    sanitizeKeybinds,
  } = await import('./keybinds');
  const {
    clampMobilePlacement,
    getDefaultMobileLayout,
    MOBILE_CONTROL_BASE_PX,
    MOBILE_OPACITY_MAX,
    MOBILE_OPACITY_MIN,
    MOBILE_SCALE_MAX,
    MOBILE_SCALE_MIN,
    sanitizeMobileLayout,
  } = await import('./mobileLayout');
  const {
    clampUiScale,
    formatUiScalePercent,
    UI_SCALE_DEFAULT,
    UI_SCALE_MAX,
    UI_SCALE_MIN,
  } = await import('./uiScale');

  // Keybind defaults & compatible shared pair (interact + mountDismount on KeyE)
  const kb = getDefaultKeybinds();
  assert.equal(kb.removeCoat, 'KeyV');
  assert.equal(kb.toggleCamera, 'F5');
  assert.equal(kb.toggleBackpack, 'Digit1');
  assert.equal(findKeybindConflict(kb, 'interact', 'KeyE'), null);
  assert.equal(findKeybindConflict(kb, 'mountDismount', 'KeyE'), null);

  // Conflict detection & replace/swap
  const blocked = applyKeybindChange(kb, 'removeCoat', 'KeyW', false);
  assert.equal(blocked.changed, false);
  assert.equal(blocked.conflictAction, 'moveForward');

  const replaced = applyKeybindChange(kb, 'removeCoat', 'KeyW', true);
  assert.equal(replaced.changed, true);
  assert.equal(replaced.keybinds.removeCoat, 'KeyW');
  assert.equal(replaced.keybinds.moveForward, 'KeyV');

  // Sanitization rejects invalid codes like Escape / Tab / empty
  const sanitizedKb = sanitizeKeybinds({
    removeCoat: 'Escape',
    toggleCamera: 'F6',
    jump: 'Tab',
  });
  assert.equal(sanitizedKb.removeCoat, DEFAULT_KEYBINDS.removeCoat);
  assert.equal(sanitizedKb.jump, DEFAULT_KEYBINDS.jump);
  assert.equal(sanitizedKb.toggleCamera, 'F6');

  // Dynamic HUD key label rewriting
  assert.equal(formatKeybindLabel('Space', 'pt-BR'), 'ESPAÇO');
  assert.equal(formatKeybindLabel('Space', 'en'), 'SPACE');
  assert.equal(
    rewritePromptKeyHint('[V] Tirar', { ...kb, removeCoat: 'KeyL' }, 'pt-BR'),
    '[L] Tirar'
  );
  assert.equal(
    rewritePromptKeyHint('[E] MONTAR\n[F] AFAGAR', { ...kb, mountDismount: 'KeyO' }, 'pt-BR'),
    '[O] MONTAR\n[F] AFAGAR'
  );

  // Mobile layout generous joystick & clamping
  const ml = getDefaultMobileLayout();
  assert.ok(MOBILE_CONTROL_BASE_PX.joystick.w >= 132);
  const clamped = clampMobilePlacement(
    { xPct: -20, yPct: 150, scale: 9, opacity: 0.01 },
    ml.joystick
  );
  assert.equal(clamped.xPct, 6);
  assert.equal(clamped.yPct, 92);
  assert.equal(clamped.scale, MOBILE_SCALE_MAX);
  assert.equal(clamped.opacity, MOBILE_OPACITY_MIN);
  const sanMl = sanitizeMobileLayout({ camera: { scale: 0.1, opacity: 3 } });
  assert.equal(sanMl.camera.scale, MOBILE_SCALE_MIN);
  assert.equal(sanMl.camera.opacity, MOBILE_OPACITY_MAX);

  // UI Scale clamping & formatting
  assert.equal(clampUiScale(0.2), UI_SCALE_MIN);
  assert.equal(clampUiScale(2.5), UI_SCALE_MAX);
  assert.equal(clampUiScale(NaN), UI_SCALE_DEFAULT);
  assert.equal(clampUiScale(1.12), 1.1);
  assert.equal(formatUiScalePercent(1.25), '125%');
});
