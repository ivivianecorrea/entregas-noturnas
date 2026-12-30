import { useCallback, useEffect, useRef, useState } from 'react';
import { AchievementsModal } from './components/AchievementsModal';
import { AuthModal } from './components/AuthModal';
import { CabinStationModal } from './components/CabinStationModal';
import {
  ConfirmActionModal,
  type ConfirmDialogAction,
} from './components/ConfirmActionModal';
import { CoopModal } from './components/CoopModal';
import { CoopOverlayHud } from './components/CoopOverlayHud';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GameHud } from './components/GameHud';
import { GameModals } from './components/GameModals';
import { MirrorAppearancePanel } from './components/MirrorAppearancePanel';
import { NarrativeCutsceneOverlay } from './components/NarrativeCutsceneOverlay';
import { OrderStampCutscene } from './components/OrderStampCutscene';
import { PhotoGalleryModal } from './components/PhotoGalleryModal';
import { RetroOverlayModal } from './components/RetroOverlayModal';
import { SoundSettingsModal } from './components/SoundSettingsModal';
import { TitleScreen } from './components/TitleScreen';
import { TitleSettingsModal } from './components/TitleSettingsModal';
import { TouchControls } from './components/TouchControls';
import { TouchLayoutEditor } from './components/TouchLayoutEditor';
import { TownCrystalsOverlay } from './components/TownCrystalsOverlay';
import { TownDialogueModal } from './components/TownDialogueModal';
import {
  ACCOUNT_ACHIEVEMENTS_CACHE_PREFIX,
  BADGE_DEFINITIONS,
  createInitialAchievementState,
  GUEST_ACHIEVEMENTS_KEY,
  loadLocalAchievementsBackup,
  saveLocalAchievementsBackup,
  type AchievementAccountState,
} from './game/achievements';
import {
  createEmptyIngredients,
  createEmptyPackedBoxes,
  createEmptyPotions,
  createEmptySeeds,
  createOrdersForDay,
} from './game/alchemy';
import {
  loadCloudAchievements,
  loadCloudGameSave,
  saveCloudAchievements,
  saveCloudGameSave,
  signOutFirebaseAccount,
  subscribeAuthAccount,
  type AuthAccountSummary,
} from './game/cloudSave';
import { MAX_WATERING_CAN_WATER } from './game/dragonflyCare';
import {
  INITIAL_HEARTH_FUEL,
  INITIAL_WOOD_SHED_STICKS,
  MAX_CARRIED_STICKS,
  MAX_HEARTH_FUEL,
  MAX_WOOD_SHED_STICKS,
} from './game/cabinFireCold';
import { VesperaEngine } from './game/engine';
import { createInitialGardenBeds } from './game/garden';
import { loadStoredLanguage } from './game/i18n';
import {
  detectInitialControlMode,
  loadStoredBottomHudHints,
} from './game/inputMode';
import {
  loadKeybinds,
  resetKeybinds,
  saveKeybinds,
  type KeybindMap,
} from './game/keybinds';
import {
  loadMobileLayout,
  resetMobileLayout,
  saveMobileLayout,
  type MobileLayoutMap,
} from './game/mobileLayout';
import { loadStoredGraphicsQuality } from './game/ps1Config';
import { loadUiScale, resetUiScale, saveUiScale } from './game/uiScale';
import { RECIPE_BOOK_TOTAL_SPREADS } from './game/recipeBook';
import {
  ACCOUNT_CACHE_KEY_PREFIX,
  GUEST_SAVE_KEY,
  loadLocalProgressBackup,
  saveLocalProgressBackup,
  type SerializableGameProgress,
} from './game/saveData';
import { START_HOUR } from './game/timeCycle';
import {
  createInitialConsumables,
  createInitialUpgrades,
  MAX_CABIN_OIL_CHARGES,
  MAX_OIL_FLASKS,
} from './game/townCatalog';
import { createInitialTownReputation } from './game/townReputation';
import type { HudSnapshot } from './game/types';
import { createInactiveWakeCutsceneHud } from './game/wakeCutscene';

const INITIAL_HUD: HudSnapshot = {
  mode: 'title',
  outcome: 'none',
  activeStation: 'none',
  activeBedId: null,
  activeOrderBoardOrderId: null,
  activeDialogue: null,
  activeOverlay: 'none',
  day: 1,
  hourFloat: START_HOUR,
  clockText: '13:30',
  phase: 'Tarde',
  season: 'spring',
  dayInSeason: 1,
  health: 100,
  maxHealth: 100,
  baseMaxHealth: 100,
  stamina: 100,
  maxStamina: 100,
  baseMaxStamina: 100,
  lanternOil: 100,
  maxLanternOil: 100,
  lanternMode: 'off',
  lanternEmber: false,
  oilFlasks: 2,
  potionsCarried: 1,
  maxPotions: 4,
  maxIngredients: 18,
  maxOilFlasks: MAX_OIL_FLASKS,
  barkCoins: 35,
  upgrades: createInitialUpgrades(),
  consumables: createInitialConsumables(),
  sprintBoostTimer: 0,
  berrySpeedTimer: 0,
  berryRegenTimer: 0,
  berryJumpTimer: 0,
  waterZone: 'dry',
  submergedEye: false,
  ingredients: createEmptyIngredients(),
  seeds: createEmptySeeds(),
  craftedPotions: createEmptyPotions(),
  shelfPotions: createEmptyPotions(),
  packedBoxes: createEmptyPackedBoxes(),
  activeParcelTownId: null,
  hasWateringCan: false,
  hasPolaroidCamera: false,
  hasBestiaryKit: false,
  hasRecipeBook: false,
  hasRaincoat: false,
  wearingRaincoat: false,
  hasMushroomCoat: false,
  wearingMushroomCoat: false,
  hasCold: false,
  coldNightsRemaining: 0,
  pendingCold: false,
  rainExposure: 0,
  coldImmunityTimer: 0,
  nearCampfire: false,
  sticksCarried: 0,
  maxCarriedSticks: MAX_CARRIED_STICKS,
  shedSticks: INITIAL_WOOD_SHED_STICKS,
  maxShedSticks: MAX_WOOD_SHED_STICKS,
  cabinHearthLit: true,
  cabinHearthFuel: INITIAL_HEARTH_FUEL,
  cabinHearthMaxFuel: MAX_HEARTH_FUEL,
  sneezeAnimActive: false,
  sneezeAnimId: 0,
  gardenBeds: createInitialGardenBeds(),
  leftHandItem: 'none',
  equippedPotionId: null,
  equippedIngredientId: null,
  holdingEmptyFlask: false,
  holdingWateringCan: false,
  holdingWaterBucket: false,
  waterBucketHasWater: false,
  wateringCanWater: MAX_WATERING_CAN_WATER,
  maxWateringCanWater: MAX_WATERING_CAN_WATER,
  wellBucketState: 'top_empty',
  holdingBestiary: false,
  holdingRecipeBook: false,
  holdingPolaroidFilm: false,
  polaroidViewfinderActive: false,
  polaroidEquipPhase: 'stored',
  polaroidShotsCount: 0,
  polaroidFilmRemaining: 10,
  polaroidFilmMax: 10,
  polaroidFilmCartridges: 0,
  polaroidReloading: false,
  polaroidZoom: 1,
  polaroidMinZoom: 1,
  polaroidMaxZoom: 2.2,
  polaroidFlashAlpha: 0,
  polaroidDeveloping: false,
  bestiaryBookPhase: 'closed',
  bestiaryBookSpread: 0,
  bestiaryBookTotalSpreads: 41,
  bestiaryDiscoveredCount: 0,
  bestiaryTotalCount: 40,
  bestiaryDiscoveredIds: [],
  bestiaryPageBounds: null,
  bestiaryFlipping: false,
  bestiaryCurrentPhotoDataUrl: null,
  bestiaryAlertText: null,
  recipeBookPhase: 'closed',
  recipeBookSpread: 0,
  recipeBookTotalSpreads: RECIPE_BOOK_TOTAL_SPREADS,
  recipeBookPageBounds: null,
  recipeBookFlipping: false,
  photoGalleryItems: [],
  photoGallerySelectedId: null,
  backpackOpen: false,
  backpackEmpty: true,
  backpackHoveredItem: null,
  cauldronIngredients: [],
  cauldronState: 'empty',
  cauldronReadyPotionId: null,
  discoveredIngredients: [],
  discoveredRecipes: [],
  packingBenchPotionId: null,
  cabinOilCharges: MAX_CABIN_OIL_CHARGES,
  maxCabinOilCharges: MAX_CABIN_OIL_CHARGES,
  carryingPurchasedOilBarrel: false,
  isCarryingBox: false,
  isCrouching: false,
  animalStealthHintText: null,
  polaroidFilmHintText: null,
  isMounted: false,
  isRidingDragonfly: false,
  dragonflyDryDays: 0,
  dragonflyHydratedToday: false,
  dragonflyCanSprint: true,
  isPointerLocked: false,
  isBeingDragged: false,
  dragIntensity: 0,
  struggleProgress: 0,
  dragMonsterName: null,
  nightEscalation: 0,
  weatherState: 'clear',
  rainIntensity: 0,
  snowIntensity: 0,
  soakedIntensity: 0,
  inCrossroadsFog: false,
  onSafeShortcut: false,
  playerX: 0,
  playerZ: 0,
  playerYaw: Math.PI,
  dragonflyX: 0,
  dragonflyZ: 14,
  dragonflyYaw: 0,
  altitude: 0,
  completedDeliveriesCount: 0,
  dayDeliveriesCount: 0,
  currentDeliveryNumber: 1,
  tutorialCompleted: false,
  tutorialReturnedToCabin: false,
  tutorialRewardGranted: false,
  tutorialDayView: null,
  lastTutorialDayRewardText: null,
  activeContractOrderId: null,
  activeContractOrderIds: [],
  carriedParcels: [],
  activeHandParcelOrderId: null,
  deliveries: createOrdersForDay(1, 1),
  orderHistory: [],
  townReputation: createInitialTownReputation(),
  activeOrderStampEvent: null,
  crystalFocusActive: false,
  crystalScreenBounds: [],
  mirrorFocusActive: false,
  faunaMarkers: [],
  activePrompt: null,
  toastMessage: null,
  healAnimActive: false,
  healAnimId: 0,
  settings: {
    headBobEnabled: true,
    ps1JitterEnabled: true,
    bottomHudHintsEnabled: loadStoredBottomHudHints(),
    muted: false,
    masterVolume: 1,
    sfxVolume: 1,
    ambienceVolume: 1,
    voicesVolume: 1,
    difficulty: 'normal',
    inputModePreference: 'auto',
    language: loadStoredLanguage(),
    graphicsQuality: loadStoredGraphicsQuality(),
  },
  activeControlMode: detectInitialControlMode(),
  score: 0,
  bestScore: 0,
  achievements: createInitialAchievementState(),
  recentBadgeUnlock: null,
  wakeCutscene: createInactiveWakeCutsceneHud(),
  narrativeCutscene: null,
  jumpscare: {
    active: false,
    seq: 0,
    progress: 0,
    phraseCount: 0,
  },
  roadGiantWarning: false,
  roadGiantBlackout: false,
};

interface PendingCloudSave {
  uid: string;
  displayName: string;
  progress: SerializableGameProgress;
  hash: string;
}

interface PendingAchievementsSave {
  uid: string;
  displayName: string;
  state: AchievementAccountState;
  hash: string;
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<VesperaEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [authReady, setAuthReady] = useState(false);
  const [account, setAccount] = useState<AuthAccountSummary | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [titleSettingsOpen, setTitleSettingsOpen] = useState(false);
  const [soundSettingsOpen, setSoundSettingsOpen] = useState(false);
  const [achievementsModalOpen, setAchievementsModalOpen] = useState(false);
  const [coopModalOpen, setCoopModalOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<ConfirmDialogAction | null>(null);
  const [uiScale, setUiScale] = useState<number>(() => loadUiScale());
  const [keybinds, setKeybinds] = useState<KeybindMap>(() => loadKeybinds());
  const [mobileLayout, setMobileLayout] = useState<MobileLayoutMap>(() => loadMobileLayout());
  const [mobileLayoutEditorOpen, setMobileLayoutEditorOpen] = useState(false);
  const [keybindCaptureActive, setKeybindCaptureActive] = useState(false);
  const [savedProgress, setSavedProgress] = useState<SerializableGameProgress | null>(null);
  const [asyncError, setAsyncError] = useState<Error | null>(null);

  const accountRef = useRef<AuthAccountSummary | null>(null);
  const hudModeRef = useRef<HudSnapshot['mode']>('title');
  const pendingCloudSaveRef = useRef<PendingCloudSave | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const lastSavedHashRef = useRef<string>('');
  const pendingAchievementsSaveRef = useRef<PendingAchievementsSave | null>(null);
  const achievementsTimerRef = useRef<number | null>(null);
  const lastSavedAchievementsHashRef = useRef<string>('');

  hudModeRef.current = hud.mode;

  const flushPendingCloudSave = useCallback(async () => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    const pending = pendingCloudSaveRef.current;
    if (!pending) return;
    pendingCloudSaveRef.current = null;
    lastSavedHashRef.current = pending.hash;
    try {
      await saveCloudGameSave(pending.uid, pending.displayName, pending.progress);
    } catch (err) {
      setAsyncError(err instanceof Error ? err : new Error(String(err)));
    }
  }, []);

  const flushPendingAchievementsSave = useCallback(async () => {
    if (achievementsTimerRef.current !== null) {
      window.clearTimeout(achievementsTimerRef.current);
      achievementsTimerRef.current = null;
    }
    const pending = pendingAchievementsSaveRef.current;
    if (!pending) return;
    pendingAchievementsSaveRef.current = null;
    lastSavedAchievementsHashRef.current = pending.hash;
    try {
      await saveCloudAchievements(pending.uid, pending.displayName, pending.state);
    } catch (err) {
      setAsyncError(err instanceof Error ? err : new Error(String(err)));
    }
  }, []);

  useEffect(() => {
    if (hud.mode !== 'title') {
      setTitleSettingsOpen((prev) => (prev ? false : prev));
      setAuthModalOpen((prev) => (prev ? false : prev));
    }
  }, [hud.mode]);

  useEffect(() => {
    if (hud.mode === 'gameover' || hud.mode === 'playing') {
      setSoundSettingsOpen((prev) => (prev ? false : prev));
    }
    if (hud.mode === 'playing') {
      setConfirmAction((prev) => (prev !== null ? null : prev));
    }
  }, [hud.mode]);

  useEffect(() => {
    engineRef.current?.setUiModalBlocked(
      authModalOpen ||
        achievementsModalOpen ||
        titleSettingsOpen ||
        soundSettingsOpen ||
        coopModalOpen ||
        mobileLayoutEditorOpen ||
        keybindCaptureActive ||
        confirmAction !== null
    );
  }, [
    authModalOpen,
    achievementsModalOpen,
    titleSettingsOpen,
    soundSettingsOpen,
    coopModalOpen,
    mobileLayoutEditorOpen,
    keybindCaptureActive,
    confirmAction,
  ]);

  useEffect(() => {
    document.documentElement.style.setProperty('--ui-scale', String(uiScale));
  }, [uiScale]);

  useEffect(() => {
    engineRef.current?.setKeybinds(keybinds);
  }, [keybinds]);

  useEffect(() => {
    const lang = hud.settings.language;
    document.documentElement.lang = lang === 'en' ? 'en' : 'pt-BR';
    document.title = lang === 'en' ? 'Night Deliveries' : 'Entregas Noturnas';
  }, [hud.settings.language]);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;
    const params = new URLSearchParams(window.location.search);
    const autostart = params.get('autostart') === '1';

    const engine = new VesperaEngine(
      mount,
      (snap) => {
        hudModeRef.current = snap.mode;
        setHud(snap);
      },
      autostart
    );
    engineRef.current = engine;

    engine.setProgressPersistHandler((progress, immediate) => {
      const hash = JSON.stringify(progress);
      if (hash === lastSavedHashRef.current) return;

      const acc = accountRef.current;
      if (!acc) {
        lastSavedHashRef.current = hash;
        saveLocalProgressBackup(GUEST_SAVE_KEY, progress);
        setSavedProgress(progress);
        return;
      }

      saveLocalProgressBackup(`${ACCOUNT_CACHE_KEY_PREFIX}${acc.uid}`, progress);
      setSavedProgress(progress);
      pendingCloudSaveRef.current = {
        uid: acc.uid,
        displayName: acc.displayName,
        progress,
        hash,
      };

      if (immediate) {
        void flushPendingCloudSave();
        return;
      }

      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
      saveTimerRef.current = window.setTimeout(() => {
        saveTimerRef.current = null;
        void flushPendingCloudSave();
      }, 2500);
    });

    engine.setAchievementsPersistHandler((state, immediate) => {
      const hash = JSON.stringify(state);
      if (hash === lastSavedAchievementsHashRef.current) return;

      const acc = accountRef.current;
      if (!acc) {
        lastSavedAchievementsHashRef.current = hash;
        saveLocalAchievementsBackup(GUEST_ACHIEVEMENTS_KEY, state);
        return;
      }

      saveLocalAchievementsBackup(`${ACCOUNT_ACHIEVEMENTS_CACHE_PREFIX}${acc.uid}`, state);
      pendingAchievementsSaveRef.current = {
        uid: acc.uid,
        displayName: acc.displayName,
        state,
        hash,
      };

      if (immediate) {
        void flushPendingAchievementsSave();
        return;
      }

      if (achievementsTimerRef.current !== null) {
        window.clearTimeout(achievementsTimerRef.current);
      }
      achievementsTimerRef.current = window.setTimeout(() => {
        achievementsTimerRef.current = null;
        void flushPendingAchievementsSave();
      }, 1500);
    });

    const handleBeforeUnload = () => {
      void flushPendingCloudSave();
      void flushPendingAchievementsSave();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      void flushPendingCloudSave();
      void flushPendingAchievementsSave();
      engine.setProgressPersistHandler(null);
      engine.setAchievementsPersistHandler(null);
      engine.dispose();
      engineRef.current = null;
    };
  }, [flushPendingCloudSave, flushPendingAchievementsSave]);

  useEffect(() => {
    let active = true;
    const unsubscribe = subscribeAuthAccount((nextAccount) => {
      accountRef.current = nextAccount;
      setAccount(nextAccount);

      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      pendingCloudSaveRef.current = null;
      lastSavedHashRef.current = '';

      if (achievementsTimerRef.current !== null) {
        window.clearTimeout(achievementsTimerRef.current);
        achievementsTimerRef.current = null;
      }
      pendingAchievementsSaveRef.current = null;
      lastSavedAchievementsHashRef.current = '';

      if (!nextAccount) {
        const guest = loadLocalProgressBackup(GUEST_SAVE_KEY);
        const guestAchievements = loadLocalAchievementsBackup(GUEST_ACHIEVEMENTS_KEY);
        if (!active) return;
        setSavedProgress(guest);
        if (guest && hudModeRef.current === 'title') {
          lastSavedHashRef.current = JSON.stringify(guest);
          engineRef.current?.applySavedProgress(guest, { enterGame: false });
        }
        const resolvedGuestAchievements = guestAchievements ?? createInitialAchievementState();
        lastSavedAchievementsHashRef.current = JSON.stringify(resolvedGuestAchievements);
        engineRef.current?.applyAchievementsState(resolvedGuestAchievements);
        setAuthReady(true);
        return;
      }

      void (async () => {
        try {
          const [cloudSave, cloudAchievements] = await Promise.all([
            loadCloudGameSave(nextAccount.uid),
            loadCloudAchievements(nextAccount.uid),
          ]);
          if (!active) return;

          const engine = engineRef.current;
          if (cloudSave) {
            lastSavedHashRef.current = JSON.stringify(cloudSave);
            setSavedProgress(cloudSave);
            if (engine) {
              const enterGame = hudModeRef.current !== 'title';
              engine.applySavedProgress(cloudSave, { enterGame });
            }
          } else if (engine && hudModeRef.current !== 'title') {
            const current = engine.exportAccountProgress();
            const hash = JSON.stringify(current);
            lastSavedHashRef.current = hash;
            setSavedProgress(current);
            await saveCloudGameSave(nextAccount.uid, nextAccount.displayName, current);
          } else {
            setSavedProgress(null);
          }

          if (cloudAchievements) {
            lastSavedAchievementsHashRef.current = JSON.stringify(cloudAchievements);
            saveLocalAchievementsBackup(
              `${ACCOUNT_ACHIEVEMENTS_CACHE_PREFIX}${nextAccount.uid}`,
              cloudAchievements
            );
            engine?.applyAchievementsState(cloudAchievements);
          } else if (engine && hudModeRef.current !== 'title') {
            const currentAch = engine.exportAchievementsState();
            lastSavedAchievementsHashRef.current = JSON.stringify(currentAch);
            saveLocalAchievementsBackup(
              `${ACCOUNT_ACHIEVEMENTS_CACHE_PREFIX}${nextAccount.uid}`,
              currentAch
            );
            await saveCloudAchievements(nextAccount.uid, nextAccount.displayName, currentAch);
          } else {
            const emptyAch = createInitialAchievementState();
            lastSavedAchievementsHashRef.current = JSON.stringify(emptyAch);
            engine?.applyAchievementsState(emptyAch);
          }

          if (active) {
            setAuthReady(true);
          }
        } catch (err) {
          if (active) {
            setAsyncError(err instanceof Error ? err : new Error(String(err)));
            setAuthReady(true);
          }
        }
      })();
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  if (asyncError) {
    throw asyncError;
  }

  const handleOpenAuthModal = useCallback(() => {
    if (hudModeRef.current !== 'title') return;
    setAuthModalOpen(true);
  }, []);

  const handleCloseAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  const handleAuthenticated = useCallback((acc: AuthAccountSummary) => {
    accountRef.current = acc;
    setAccount(acc);
  }, []);

  const handleOpenTitleSettings = useCallback(() => {
    setTitleSettingsOpen(true);
  }, []);

  const handleCloseTitleSettings = useCallback(() => {
    setTitleSettingsOpen(false);
  }, []);

  const handleOpenSoundSettings = useCallback(() => {
    setSoundSettingsOpen(true);
  }, []);

  const handleCloseSoundSettings = useCallback(() => {
    setSoundSettingsOpen(false);
  }, []);

  const handleOpenAchievements = useCallback(() => {
    if (hudModeRef.current === 'playing') {
      engineRef.current?.togglePause();
    }
    setAchievementsModalOpen(true);
  }, []);

  const handleCloseAchievements = useCallback(() => {
    setAchievementsModalOpen(false);
  }, []);

  const handleOpenCoopModal = useCallback(() => {
    setCoopModalOpen(true);
  }, []);

  const handleCloseCoopModal = useCallback(() => {
    setCoopModalOpen(false);
  }, []);

  const handleCancelConfirm = useCallback(() => {
    setConfirmAction(null);
  }, []);

  const handleChangeUiScale = useCallback((nextScale: number) => {
    const clamped = saveUiScale(nextScale);
    setUiScale(clamped);
  }, []);

  const handleResetUiScale = useCallback(() => {
    const def = resetUiScale();
    setUiScale(def);
  }, []);

  const handleChangeKeybinds = useCallback((next: KeybindMap) => {
    saveKeybinds(next);
    setKeybinds(next);
    engineRef.current?.setKeybinds(next);
  }, []);

  const handleResetKeybinds = useCallback(() => {
    const defaults = resetKeybinds();
    setKeybinds(defaults);
    engineRef.current?.setKeybinds(defaults);
  }, []);

  const handleChangeMobileLayout = useCallback((next: MobileLayoutMap) => {
    saveMobileLayout(next);
    setMobileLayout(next);
  }, []);

  const handleResetMobileLayout = useCallback(() => {
    const defaults = resetMobileLayout();
    setMobileLayout(defaults);
  }, []);

  const handleOpenMobileLayoutEditor = useCallback(() => {
    setMobileLayoutEditorOpen(true);
  }, []);

  const handleCloseMobileLayoutEditor = useCallback(() => {
    setMobileLayoutEditorOpen(false);
  }, []);

  const handleCloseOverlay = useCallback(() => {
    engineRef.current?.closeOverlay();
  }, []);

  const handleCloseOverlaySilent = useCallback(() => {
    engineRef.current?.closeOverlay(false);
  }, []);

  const handleCloseStationModal = useCallback(() => {
    engineRef.current?.closeStationModal();
  }, []);

  const handleLogout = useCallback(() => {
    void (async () => {
      if (hudModeRef.current !== 'title') {
        engineRef.current?.returnToTitle();
      }
      await Promise.all([flushPendingCloudSave(), flushPendingAchievementsSave()]);
      await signOutFirebaseAccount();
    })();
  }, [flushPendingCloudSave, flushPendingAchievementsSave]);

  const handleContinueSaved = useCallback(() => {
    if (!savedProgress) return;
    lastSavedHashRef.current = JSON.stringify(savedProgress);
    engineRef.current?.applySavedProgress(savedProgress, { enterGame: true });
  }, [savedProgress]);

  return (
    <ErrorBoundary>
      <main className="relative h-screen w-screen overflow-hidden bg-[#120b06]">
        <div
          ref={canvasMountRef}
          className="absolute inset-0 h-full w-full"
          aria-label={
            hud.settings.language === 'en'
              ? 'Night Deliveries 3D World'
              : 'Mundo 3D de Entregas Noturnas'
          }
        />

        <div
          className="ps1-scanlines pointer-events-none fixed inset-0 z-[5] opacity-20"
          aria-hidden="true"
        />

        {hud.mode === 'title' && (
          <TitleScreen
            difficulty={hud.settings.difficulty}
            language={hud.settings.language}
            activeControlMode={hud.activeControlMode}
            authReady={authReady}
            account={account}
            savedRunDay={savedProgress ? savedProgress.day : null}
            onChangeDifficulty={(difficulty) => engineRef.current?.setDifficulty(difficulty)}
            onChangeLanguage={(lang) => engineRef.current?.setLanguage(lang)}
            onContinueSaved={savedProgress ? handleContinueSaved : undefined}
            onStart={() => {
              if (savedProgress) {
                setConfirmAction('new_shift');
              } else {
                engineRef.current?.startNewGame();
              }
            }}
            onOpenSettings={handleOpenTitleSettings}
            onOpenAuth={handleOpenAuthModal}
            onLogout={handleLogout}
            coopConnected={Boolean(hud.coop?.peerConnected)}
            onOpenCoop={handleOpenCoopModal}
          />
        )}

        {hud.mode === 'playing' && (
          <>
            <GameHud
              hud={hud}
              keybinds={keybinds}
              onOpenAchievements={handleOpenAchievements}
              onTogglePause={() => engineRef.current?.togglePause()}
              onToggleMute={() => engineRef.current?.toggleMute()}
              onToggleHeadBob={() => engineRef.current?.toggleHeadBob()}
              onToggleOverlay={(overlay) => engineRef.current?.toggleOverlay(overlay)}
              onToggleWateringCan={() => engineRef.current?.equipLeftHand('watering_can')}
              onToggleCarryBox={() => engineRef.current?.equipLeftHand('parcel_box')}
              onUnequipHands={() => engineRef.current?.unequipHandItems()}
              onUseOilFlask={() => engineRef.current?.useOilFlask()}
              onUseSoundFlask={() => engineRef.current?.useSoundFlask()}
              onUseFairySweet={() => engineRef.current?.useFairySweet()}
              onUseSprintTonic={() => engineRef.current?.useSprintTonic()}
              onUseHotTea={() => engineRef.current?.useHotTea()}
              onUseWarmElixir={() => engineRef.current?.useWarmElixir()}
              onUnequipRaincoat={() => engineRef.current?.unequipRaincoat()}
              onUnequipMushroomCoat={() => engineRef.current?.unequipMushroomCoat()}
              onTogglePolaroid={() => engineRef.current?.togglePolaroidViewfinder()}
              onShootPolaroid={() => engineRef.current?.capturePolaroidPhoto()}
              onReloadPolaroid={() => engineRef.current?.reloadPolaroidFilm()}
              onEquipPolaroidFilm={() => engineRef.current?.equipPolaroidFilmInHand()}
              onAdjustPolaroidZoom={(deltaSteps) => engineRef.current?.adjustPolaroidZoom(deltaSteps)}
              onToggleBestiary={() => engineRef.current?.toggleBestiaryInHand()}
              onBestiaryPrevPage={() => engineRef.current?.stepBestiaryPage(-1)}
              onBestiaryNextPage={() => engineRef.current?.stepBestiaryPage(1)}
              onBestiaryIndex={() => engineRef.current?.jumpBestiaryToSpread(0)}
              onBestiaryJumpToSpread={(spread) => engineRef.current?.jumpBestiaryToSpread(spread)}
              onBestiaryCloseBook={() => engineRef.current?.closeBestiaryBook(false)}
              onToggleRecipeBook={() => engineRef.current?.toggleRecipeBookInHand()}
              onRecipeBookPrevPage={() => engineRef.current?.stepRecipeBookPage(-1)}
              onRecipeBookNextPage={() => engineRef.current?.stepRecipeBookPage(1)}
              onRecipeBookIndex={() => engineRef.current?.jumpRecipeBookToSpread(0)}
              onRecipeBookJumpToSpread={(spread) =>
                engineRef.current?.jumpRecipeBookToSpread(spread)
              }
              onRecipeBookCloseBook={() => engineRef.current?.closeRecipeBook(false)}
              onRequestLock={() => engineRef.current?.requestPointerLock()}
              onSkipWakeCutscene={() => engineRef.current?.skipWakeCutscene()}
            />
            <CoopOverlayHud
              coop={hud.coop}
              language={hud.settings.language}
              onSendChat={(text) => engineRef.current?.sendCoopChatMessage(text)}
              onCloseChat={() => engineRef.current?.setCoopChatOpen(false)}
              onToggleRadioMute={() => engineRef.current?.toggleCoopRadioMute()}
              onTriggerPing={() => engineRef.current?.triggerCoopPing()}
            />
            <TouchControls
              hud={hud}
              layout={mobileLayout}
              hiddenForEditor={mobileLayoutEditorOpen}
              onMoveChange={(strafe, forward, sprint) =>
                engineRef.current?.setTouchMovement(strafe, forward, sprint)
              }
              onPrimaryAction={() => engineRef.current?.triggerTouchPrimaryAction()}
              onSecondaryAction={() => engineRef.current?.triggerTouchSecondaryAction()}
              onMountDismount={() => engineRef.current?.triggerMountDismount()}
              onToggleCamera={() => engineRef.current?.toggleCameraPerspective()}
              onToggleBackpack={() => engineRef.current?.toggleBackpack3D()}
              onJumpChange={(held) => engineRef.current?.setTouchJumpHeld(held)}
              onDescendChange={(held) => engineRef.current?.setTouchDescendHeld(held)}
              onToggleCrouch={() => engineRef.current?.toggleCrouch()}
              onToggleLantern={() => engineRef.current?.toggleLanternMode()}
              onUseHotTea={() => engineRef.current?.useHotTea()}
              onUseWarmElixir={() => engineRef.current?.useWarmElixir()}
              onUnequipRaincoat={() => engineRef.current?.unequipRaincoat()}
              onUnequipMushroomCoat={() => engineRef.current?.unequipMushroomCoat()}
              onTogglePolaroid={() => engineRef.current?.togglePolaroidViewfinder()}
              onShootPolaroid={() => engineRef.current?.capturePolaroidPhoto()}
              onReloadPolaroid={() => engineRef.current?.reloadPolaroidFilm()}
              onAdjustPolaroidZoom={(deltaSteps) => engineRef.current?.adjustPolaroidZoom(deltaSteps)}
              onToggleBestiary={() => engineRef.current?.toggleBestiaryInHand()}
              onBestiaryPrevPage={() => engineRef.current?.stepBestiaryPage(-1)}
              onBestiaryNextPage={() => engineRef.current?.stepBestiaryPage(1)}
              onBestiaryIndex={() => engineRef.current?.jumpBestiaryToSpread(0)}
              onBestiaryCloseBook={() => engineRef.current?.closeBestiaryBook(false)}
              onToggleRecipeBook={() => engineRef.current?.toggleRecipeBookInHand()}
              onRecipeBookPrevPage={() => engineRef.current?.stepRecipeBookPage(-1)}
              onRecipeBookNextPage={() => engineRef.current?.stepRecipeBookPage(1)}
              onRecipeBookIndex={() => engineRef.current?.jumpRecipeBookToSpread(0)}
              onRecipeBookCloseBook={() => engineRef.current?.closeRecipeBook(false)}
            />
          </>
        )}

        {hud.mode === 'playing' && (
          <RetroOverlayModal
            hud={hud}
            onClose={handleCloseOverlay}
            onToggleCarryBox={() => engineRef.current?.equipLeftHand('parcel_box')}
            onAbandonOrder={(orderId) => engineRef.current?.abandonActiveOrder(orderId)}
          />
        )}

        {hud.mode === 'playing' &&
          hud.activeOrderStampEvent &&
          !hud.narrativeCutscene?.active && (
          <OrderStampCutscene
            event={hud.activeOrderStampEvent}
            upgrades={hud.upgrades}
            townReputation={hud.townReputation}
            lang={hud.settings.language}
            onStampHit={(success) => engineRef.current?.playStampSfx(success)}
            onComplete={(eventId) => engineRef.current?.dismissOrderStampCutscene(eventId)}
          />
        )}

        {hud.mode === 'playing' && (
          <NarrativeCutsceneOverlay
            cutscene={hud.narrativeCutscene}
            onAdvance={() => engineRef.current?.advanceNarrativeCutscene()}
            onRevealLetter={(ch, idx) => engineRef.current?.playNarrativeLetterSound(ch, idx)}
            onStopTypewriterAudio={() => engineRef.current?.stopNarrativeTypewriterAudio()}
          />
        )}

        {hud.mode === 'playing' && hud.crystalFocusActive && (
          <TownCrystalsOverlay
            crystalBounds={hud.crystalScreenBounds}
            townReputation={hud.townReputation}
            lang={hud.settings.language}
            controlMode={hud.activeControlMode}
          />
        )}

        {hud.mode === 'playing' && hud.mirrorFocusActive && (
          <>
            {(hud.coop?.phase === 'hosting' ||
              hud.coop?.phase === 'connecting' ||
              hud.coop?.phase === 'connected') && (
              <MirrorAppearancePanel
                language={hud.settings.language}
                hatColor={hud.appearance?.hatColor}
                bodyColor={hud.appearance?.bodyColor}
                onSelectHatColor={(hatColor) => engineRef.current?.setPlayerHatColor(hatColor)}
                onSelectBodyColor={(bodyColor) => engineRef.current?.setPlayerBodyColor(bodyColor)}
              />
            )}
            <div
              data-mirror-inspect-bar="true"
              className="pointer-events-none fixed inset-x-0 bottom-6 z-30 flex justify-center px-4 select-none"
            >
            {hud.activeControlMode === 'touch' ? (
              <div className="pointer-events-auto font-pixel flex items-center gap-2 border-2 border-white bg-black/80 px-2.5 py-1.5 text-xs font-bold text-white shadow-[2px_2px_0px_#000000]">
                <button
                  type="button"
                  onClick={() => engineRef.current?.rotateMirrorPreview(-Math.PI / 4)}
                  className="cursor-pointer border border-white/70 bg-black/70 px-2.5 py-1 text-white active:bg-white active:text-black"
                  aria-label={hud.settings.language === 'en' ? 'Rotate left' : 'Girar à esquerda'}
                >
                  ◀
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.toggleMirrorCrouchPreview()}
                  className="cursor-pointer border border-white/70 bg-black/70 px-2.5 py-1 text-white active:bg-white active:text-black"
                >
                  {hud.settings.language === 'en' ? 'Crouch' : 'Agachar'}
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.triggerMirrorJumpPreview()}
                  className="cursor-pointer border border-white/70 bg-black/70 px-2.5 py-1 text-white active:bg-white active:text-black"
                >
                  {hud.settings.language === 'en' ? 'Jump' : 'Pular'}
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.rotateMirrorPreview(Math.PI / 4)}
                  className="cursor-pointer border border-white/70 bg-black/70 px-2.5 py-1 text-white active:bg-white active:text-black"
                  aria-label={hud.settings.language === 'en' ? 'Rotate right' : 'Girar à direita'}
                >
                  ▶
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.closeMirrorInspect()}
                  className="cursor-pointer border border-white bg-white/15 px-3 py-1 text-white active:bg-white active:text-black"
                >
                  {hud.settings.language === 'en' ? 'Exit' : 'Sair'}
                </button>
              </div>
            ) : (
              <div className="pointer-events-auto font-pixel flex items-center gap-3 border-2 border-white bg-black/80 px-4 py-1.5 text-xs font-bold tracking-wide text-white shadow-[2px_2px_0px_#000000]">
                <span className="text-white/90">
                  {hud.settings.language === 'en'
                    ? '[A/D] Rotate · [W/S] Walk · [Ctrl] Crouch · [Space] Jump'
                    : '[A/D] Girar · [W/S] Andar · [Ctrl] Agachar · [Espaço] Pular'}
                </span>
                <button
                  type="button"
                  onClick={() => engineRef.current?.closeMirrorInspect()}
                  className="cursor-pointer border-l border-white/50 pl-3 text-white hover:underline hover:decoration-2 hover:underline-offset-4 focus-visible:outline-none"
                >
                  {hud.settings.language === 'en' ? '[E / Esc] Exit' : '[E / Esc] Sair'}
                </button>
              </div>
            )}
          </div>
          </>
        )}

        {hud.mode === 'playing' && (
          <PhotoGalleryModal
            hud={hud}
            onSelectPhoto={(id) => engineRef.current?.selectPhotoGalleryItem(id)}
            onSaveMemo={(id, memo, dateStamp) =>
              engineRef.current?.updatePolaroidMemo(id, memo, dateStamp)
            }
            onResetMemo={(id) => engineRef.current?.resetPolaroidMemo(id)}
            onClose={handleCloseOverlaySilent}
          />
        )}

        {hud.mode === 'playing' && (
          <CabinStationModal
            hud={hud}
            onClose={handleCloseStationModal}
            onSelectOrder={(orderId) => engineRef.current?.selectActiveOrder(orderId)}
            onAbandonOrder={(orderId) => engineRef.current?.abandonActiveOrder(orderId)}
            onPlantSeed={(seedId) => engineRef.current?.plantSeedInActiveBed(seedId)}
          />
        )}

        {hud.mode === 'playing' && hud.activeDialogue !== null && (
          <TownDialogueModal
            hud={hud}
            onClose={() => engineRef.current?.closeDialogueModal()}
            onBuyOffer={(shopId, offerId) => engineRef.current?.buyShopOffer(shopId, offerId)}
            onConfirmDelivery={() => engineRef.current?.confirmRecipientDelivery()}
          />
        )}

        {(hud.mode === 'paused' || hud.mode === 'gameover') && (
          <GameModals
            hud={hud}
            uiScale={uiScale}
            keybinds={keybinds}
            onChangeUiScale={handleChangeUiScale}
            onResetUiScale={handleResetUiScale}
            onChangeKeybinds={handleChangeKeybinds}
            onResetKeybinds={handleResetKeybinds}
            onOpenMobileLayoutEditor={handleOpenMobileLayoutEditor}
            onResetMobileLayout={handleResetMobileLayout}
            onKeybindCaptureChange={setKeybindCaptureActive}
            onOpenAchievements={handleOpenAchievements}
            onOpenSoundSettings={handleOpenSoundSettings}
            onOpenCoop={handleOpenCoopModal}
            onResume={() => engineRef.current?.resumeGame()}
            onRestartDay={() => setConfirmAction('restart_day')}
            onNextDay={() => engineRef.current?.startNextDay()}
            onReturnTitle={() => engineRef.current?.returnToTitle()}
            onToggleHeadBob={() => engineRef.current?.toggleHeadBob()}
            onTogglePs1Jitter={() => engineRef.current?.togglePs1Jitter()}
            onToggleBottomHudHints={() => engineRef.current?.toggleBottomHudHints()}
            onCycleInputMode={() => engineRef.current?.cycleInputModePreference()}
            onCycleGraphicsQuality={() => engineRef.current?.cycleGraphicsQuality()}
            onChangeLanguage={(lang) => engineRef.current?.setLanguage(lang)}
          />
        )}

        <TitleSettingsModal
          open={hud.mode === 'title' && titleSettingsOpen}
          disabledEscape={achievementsModalOpen || soundSettingsOpen || mobileLayoutEditorOpen}
          language={hud.settings.language}
          inputModePreference={hud.settings.inputModePreference}
          activeControlMode={hud.activeControlMode}
          bottomHudHintsEnabled={hud.settings.bottomHudHintsEnabled}
          graphicsQuality={hud.settings.graphicsQuality ?? 'high'}
          muted={hud.settings.muted}
          masterVolume={hud.settings.masterVolume}
          uiScale={uiScale}
          keybinds={keybinds}
          unlockedAchievementCount={hud.achievements.unlockedIds.length}
          totalAchievementCount={BADGE_DEFINITIONS.length}
          onChangeLanguage={(lang) => engineRef.current?.setLanguage(lang)}
          onChangeInputMode={(pref) => engineRef.current?.setInputModePreference(pref)}
          onChangeBottomHudHints={(enabled) =>
            engineRef.current?.setBottomHudHintsEnabled(enabled)
          }
          onChangeGraphicsQuality={(mode) => engineRef.current?.setGraphicsQuality(mode)}
          onChangeUiScale={handleChangeUiScale}
          onResetUiScale={handleResetUiScale}
          onChangeKeybinds={handleChangeKeybinds}
          onResetKeybinds={handleResetKeybinds}
          onOpenMobileLayoutEditor={handleOpenMobileLayoutEditor}
          onResetMobileLayout={handleResetMobileLayout}
          onKeybindCaptureChange={setKeybindCaptureActive}
          onOpenSoundSettings={handleOpenSoundSettings}
          onOpenAchievements={handleOpenAchievements}
          onClose={handleCloseTitleSettings}
        />

        <TouchLayoutEditor
          open={mobileLayoutEditorOpen}
          language={hud.settings.language}
          layout={mobileLayout}
          onChangeLayout={handleChangeMobileLayout}
          onResetLayout={handleResetMobileLayout}
          onClose={handleCloseMobileLayoutEditor}
        />

        <SoundSettingsModal
          open={soundSettingsOpen}
          language={hud.settings.language}
          muted={hud.settings.muted}
          volumes={{
            masterVolume: hud.settings.masterVolume,
            sfxVolume: hud.settings.sfxVolume,
            ambienceVolume: hud.settings.ambienceVolume,
            voicesVolume: hud.settings.voicesVolume,
          }}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onChangeVolume={(key, val) => {
            const cat =
              key === 'masterVolume'
                ? 'master'
                : key === 'sfxVolume'
                ? 'sfx'
                : key === 'ambienceVolume'
                ? 'ambience'
                : 'voices';
            engineRef.current?.setVolumeSettings({ [key]: val }, cat);
          }}
          onReset={() => engineRef.current?.resetVolumeSettings()}
          onClose={handleCloseSoundSettings}
        />

        <AchievementsModal
          open={achievementsModalOpen}
          language={hud.settings.language}
          achievements={hud.achievements}
          account={account}
          onClose={handleCloseAchievements}
        />

        <AuthModal
          open={hud.mode === 'title' && authModalOpen}
          language={hud.settings.language}
          onClose={handleCloseAuthModal}
          onAuthenticated={handleAuthenticated}
          onPlayAsGuest={handleCloseAuthModal}
        />

        <CoopModal
          open={coopModalOpen}
          language={hud.settings.language}
          status={hud.coop}
          onCreateRoom={() => engineRef.current?.createCoopRoom()}
          onJoinRoom={(code) => engineRef.current?.joinCoopRoom(code)}
          onLeaveRoom={() => engineRef.current?.leaveCoopRoom()}
          onClose={handleCloseCoopModal}
        />

        <ConfirmActionModal
          action={confirmAction}
          language={hud.settings.language}
          day={confirmAction === 'new_shift' ? (savedProgress?.day ?? hud.day) : hud.day}
          onCancel={handleCancelConfirm}
          onConfirm={() => {
            const action = confirmAction;
            setConfirmAction(null);
            if (action === 'restart_day') {
              engineRef.current?.restartCurrentDay();
            } else if (action === 'new_shift') {
              engineRef.current?.startNewGame();
            }
          }}
        />
      </main>
    </ErrorBoundary>
  );
}

