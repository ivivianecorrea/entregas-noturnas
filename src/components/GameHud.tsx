import React, { useEffect, useRef, useState } from 'react';
import {
  CAULDRON_RECIPE_BOOK,
  shouldShowNightRiskHudBlock,
} from '../game/alchemy';
import { getCameraZoomBounds } from '../game/bestiary';
import {
  getCameraLensDisplayName,
  getStalkerJumpscarePhrases,
  getStalkerPrimaryPhrase,
  getTimePhaseLabel,
  getTownName,
} from '../game/i18n';
import { adaptControlPromptText } from '../game/inputMode';
import {
  DEFAULT_KEYBINDS,
  formatKeyTag,
  type KeybindMap,
  rewritePromptKeyHint,
} from '../game/keybinds';
import { getMaxActiveParcels } from '../game/townCatalog';
import {
  computeUrgentRemainingHours,
  formatUrgentCountdownClock,
} from '../game/townReputation';
import { CABIN_CENTER } from '../game/physics';
import { getSeasonLabel } from '../game/seasons';
import type { HudSnapshot, SeasonId } from '../game/types';
import { computeHudWeatherTemperature, type HudWeatherTempInfo } from '../game/weather';
import { BestiaryBookOverlay } from './BestiaryBookOverlay';
import { PixelBadgeIcon, PixelTrophyIcon } from './PixelBadgeIcon';
import { PixelCelestialIcon } from './PixelCelestialIcon';
import { PixelMushroomCoatIcon } from './PixelMushroomCoatIcon';
import { PixelRaincoatIcon } from './PixelRaincoatIcon';
import { PixelShopItemIcon } from './PixelShopItemIcon';
import { RecipeBookOverlay } from './RecipeBookOverlay';

interface GameHudProps {
  hud: HudSnapshot;
  keybinds?: KeybindMap;
  onOpenAchievements: () => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onToggleHeadBob: () => void;
  onToggleOverlay: (overlay: 'list' | 'map' | 'backpack') => void;
  onToggleWateringCan: () => void;
  onToggleCarryBox: () => void;
  onUnequipHands: () => void;
  onUseOilFlask: () => void;
  onUseSoundFlask: () => void;
  onUseFairySweet: () => void;
  onUseSprintTonic: () => void;
  onUseHotTea: () => void;
  onUseWarmElixir: () => void;
  onUnequipRaincoat: () => void;
  onUnequipMushroomCoat: () => void;
  onTogglePolaroid: () => void;
  onShootPolaroid: () => void;
  onReloadPolaroid: () => void;
  onEquipPolaroidFilm: () => void;
  onAdjustPolaroidZoom: (deltaSteps: number) => void;
  onToggleBestiary: () => void;
  onBestiaryPrevPage: () => void;
  onBestiaryNextPage: () => void;
  onBestiaryIndex: () => void;
  onBestiaryJumpToSpread: (spread: number) => void;
  onBestiaryCloseBook: () => void;
  onToggleRecipeBook: () => void;
  onRecipeBookPrevPage: () => void;
  onRecipeBookNextPage: () => void;
  onRecipeBookIndex: () => void;
  onRecipeBookJumpToSpread: (spread: number) => void;
  onRecipeBookCloseBook: () => void;
  onRequestLock: () => void;
  onSkipWakeCutscene: () => void;
}

type StatBarTone = 'health' | 'stamina' | 'oil';

const BAR_PALETTE: Record<
  StatBarTone,
  {
    trackClass: string;
    fill: string;
    highlight: string;
  }
> = {
  health: {
    trackClass: 'bg-black/65',
    fill: '#ffffff',
    highlight: '#ffffff',
  },
  stamina: {
    trackClass: 'bg-black/65',
    fill: '#ffffff',
    highlight: '#ffffff',
  },
  oil: {
    trackClass: 'bg-black/65',
    fill: '#ffffff',
    highlight: '#ffffff',
  },
};

const PixelStatBar: React.FC<{
  label: string;
  percent: number;
  tone: StatBarTone;
  widthClass: string;
  capPercent?: number;
  coldLocked?: boolean;
  capBadgeText?: string;
}> = React.memo(({ label, percent, tone, widthClass, capPercent = 100, coldLocked = false, capBadgeText }) => {
  const clampedCap = Math.max(10, Math.min(100, capPercent));
  const clamped = Math.max(0, Math.min(clampedCap, percent));
  const fillUnits = clamped <= 0 ? 0 : Math.max(2, (clamped / 100) * 120);
  const capUnits = (clampedCap / 100) * 120;
  const isCapped = coldLocked || clampedCap < 99.5;
  const palette = BAR_PALETTE[tone];
  const frostStripes: number[] = [];
  if (isCapped) {
    for (let x = Math.ceil(capUnits) + 2; x < 119; x += 6) {
      frostStripes.push(x);
    }
  }

  return (
    <div className={widthClass}>
      <div className="ps1-hud-text mb-1 flex items-baseline justify-between gap-2 text-base leading-none">
        <span>{label}</span>
        {isCapped && capBadgeText && (
          <span className="text-xs font-bold tracking-tight text-[#8fe0ff]">
            {capBadgeText}
          </span>
        )}
      </div>
      <div
        className={`h-5 w-full border-2 p-[2px] shadow-[2px_2px_0px_#000000] sm:h-6 ${
          isCapped ? 'border-[#9fe3ff]' : 'border-white'
        } ${palette.trackClass}`}
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(clamped)}
      >
        <svg
          viewBox="0 0 120 12"
          preserveAspectRatio="none"
          shapeRendering="crispEdges"
          className="block h-full w-full"
          aria-hidden="true"
        >
          {fillUnits > 0 && (
            <>
              <rect
                x="0"
                y="0"
                width={fillUnits}
                height="12"
                fill={isCapped ? '#d9f2ff' : palette.fill}
              />
              <rect
                x="0"
                y="0"
                width={fillUnits}
                height="3"
                fill={isCapped ? '#ffffff' : palette.highlight}
              />
            </>
          )}
          {isCapped && capUnits < 120 && (
            <>
              <rect
                x={capUnits}
                y="0"
                width={120 - capUnits}
                height="12"
                fill="#193852"
              />
              {frostStripes.map((sx) => (
                <g key={sx}>
                  <rect x={sx} y="1" width="2" height="4" fill="#5eb8eb" opacity="0.75" />
                  <rect x={sx + 2} y="6" width="2" height="5" fill="#8be0ff" opacity="0.6" />
                </g>
              ))}
              <rect
                x={Math.max(0, capUnits - 1.5)}
                y="0"
                width="2.5"
                height="12"
                fill="#7cd4fc"
              />
            </>
          )}
        </svg>
      </div>
    </div>
  );
});

const PixelHealingFlaskFpp: React.FC = React.memo(() => (
  <div
    className="pointer-events-none fixed bottom-28 left-6 z-20 sm:bottom-32 sm:left-8"
    aria-hidden="true"
  >
    <div className="ps1-heal-flask relative h-28 w-28 sm:h-32 sm:w-32">
      {/* Subtle red pixel healing particles */}
      <span className="ps1-heal-spark-1 absolute left-9 top-3 h-1.5 w-1.5 bg-[#ff4d5a] shadow-[1px_1px_0px_#000000]" />
      <span className="ps1-heal-spark-2 absolute left-14 top-5 h-2 w-2 bg-[#ff99a2] shadow-[1px_1px_0px_#000000]" />
      <span className="ps1-heal-spark-3 absolute left-16 top-8 h-1.5 w-1.5 bg-[#d92332] shadow-[1px_1px_0px_#000000]" />
      <span className="ps1-heal-spark-1 absolute left-11 top-10 h-1.5 w-1.5 bg-[#ff4d5a] shadow-[1px_1px_0px_#000000]" />

      <svg
        viewBox="0 0 24 24"
        shapeRendering="crispEdges"
        className="block h-full w-full drop-shadow-[3px_3px_0px_#000000] [image-rendering:pixelated]"
      >
        {/* Cork stopper (pops free as the bottle tilts) */}
        <g className="ps1-heal-cork">
          <rect x="9" y="1" width="6" height="1" fill="#140708" />
          <rect x="9" y="2" width="1" height="3" fill="#140708" />
          <rect x="14" y="2" width="1" height="3" fill="#140708" />
          <rect x="10" y="2" width="4" height="3" fill="#8c5a2b" />
          <rect x="10" y="2" width="2" height="2" fill="#b87e46" />
          <rect x="12" y="3" width="2" height="2" fill="#5c3718" />
        </g>

        {/* Rustic bottle outline */}
        <rect x="8" y="5" width="8" height="1" fill="#140708" />
        <rect x="8" y="6" width="1" height="2" fill="#140708" />
        <rect x="15" y="6" width="1" height="2" fill="#140708" />
        <rect x="9" y="8" width="1" height="2" fill="#140708" />
        <rect x="14" y="8" width="1" height="2" fill="#140708" />
        <rect x="6" y="10" width="3" height="1" fill="#140708" />
        <rect x="15" y="10" width="3" height="1" fill="#140708" />
        <rect x="5" y="11" width="1" height="2" fill="#140708" />
        <rect x="18" y="11" width="1" height="2" fill="#140708" />
        <rect x="4" y="13" width="1" height="6" fill="#140708" />
        <rect x="19" y="13" width="1" height="6" fill="#140708" />
        <rect x="5" y="19" width="1" height="2" fill="#140708" />
        <rect x="18" y="19" width="1" height="2" fill="#140708" />
        <rect x="6" y="21" width="12" height="1" fill="#140708" />

        {/* Rustic glass neck & upper air pocket */}
        <rect x="9" y="6" width="6" height="2" fill="#c9ded9" />
        <rect x="10" y="6" width="2" height="2" fill="#eaf7f4" />
        <rect x="10" y="8" width="4" height="2" fill="#9cb5af" />
        <rect x="10" y="8" width="1" height="2" fill="#dff2ee" />
        <rect x="6" y="11" width="12" height="2" fill="#b4cec8" />
        <rect x="5" y="13" width="14" height="1" fill="#9cb5af" />

        {/* Glowing crimson/red healing liquid inside rustic glass */}
        <rect x="5" y="14" width="14" height="5" fill="#d92332" />
        <rect x="6" y="19" width="12" height="2" fill="#8f111d" />
        <rect x="6" y="14" width="11" height="2" fill="#ff4d5a" />
        <rect x="6" y="18" width="12" height="1" fill="#a81422" />
        <rect x="15" y="15" width="3" height="4" fill="#8f111d" />

        {/* Glass reflections & bright specular glint */}
        <rect x="6" y="12" width="2" height="5" fill="#ffd6da" opacity="0.85" />
        <rect x="7" y="11" width="2" height="1" fill="#ffffff" />
        <rect x="6" y="13" width="1" height="4" fill="#ffffff" />
        <rect x="17" y="12" width="1" height="6" fill="#7c9690" />
      </svg>
    </div>
  </div>
));

const PixelPauseIcon: React.FC = React.memo(() => (
  <svg
    width={24}
    height={24}
    viewBox="0 0 16 16"
    shapeRendering="crispEdges"
    className="block drop-shadow-[2px_2px_0px_#000000]"
    aria-hidden="true"
  >
    {/* Dark pixel outline */}
    <rect x="3" y="2" width="4" height="12" fill="#000000" />
    <rect x="9" y="2" width="4" height="12" fill="#000000" />
    {/* Crisp white pixel pause bars */}
    <rect x="4" y="3" width="2" height="10" fill="#ffffff" />
    <rect x="10" y="3" width="2" height="10" fill="#ffffff" />
  </svg>
));

const PixelWeatherIcon: React.FC<{ tone: HudWeatherTempInfo['tone'] }> = React.memo(({ tone }) => {
  if (tone === 'storm') {
    return (
      <svg
        width={16}
        height={16}
        viewBox="0 0 12 12"
        shapeRendering="crispEdges"
        className="block shrink-0 drop-shadow-[2px_2px_0px_#000000]"
        aria-hidden="true"
      >
        <rect x="3" y="2" width="6" height="3" fill="#9fb2c9" />
        <rect x="2" y="3" width="8" height="3" fill="#7f95b2" />
        <rect x="6" y="6" width="2" height="2" fill="#ffe066" />
        <rect x="5" y="8" width="2" height="2" fill="#ffe066" />
        <rect x="4" y="10" width="2" height="1" fill="#ffd23f" />
        <rect x="2" y="8" width="1" height="2" fill="#7fc8ff" />
        <rect x="9" y="8" width="1" height="2" fill="#7fc8ff" />
      </svg>
    );
  }
  if (tone === 'rain') {
    return (
      <svg
        width={16}
        height={16}
        viewBox="0 0 12 12"
        shapeRendering="crispEdges"
        className="block shrink-0 drop-shadow-[2px_2px_0px_#000000]"
        aria-hidden="true"
      >
        <rect x="3" y="2" width="6" height="3" fill="#d9e7f5" />
        <rect x="2" y="3" width="8" height="3" fill="#b4cce3" />
        <rect x="3" y="7" width="1" height="2" fill="#7fc8ff" />
        <rect x="6" y="8" width="1" height="2" fill="#7fc8ff" />
        <rect x="8" y="7" width="1" height="2" fill="#7fc8ff" />
      </svg>
    );
  }
  if (tone === 'cold') {
    return (
      <svg
        width={16}
        height={16}
        viewBox="0 0 12 12"
        shapeRendering="crispEdges"
        className="block shrink-0 drop-shadow-[2px_2px_0px_#000000]"
        aria-hidden="true"
      >
        <rect x="5" y="1" width="2" height="10" fill="#bfe6ff" />
        <rect x="1" y="5" width="10" height="2" fill="#bfe6ff" />
        <rect x="3" y="3" width="6" height="1" fill="#e6f6ff" />
        <rect x="3" y="8" width="6" height="1" fill="#e6f6ff" />
        <rect x="5" y="5" width="2" height="2" fill="#ffffff" />
      </svg>
    );
  }
  return (
    <svg
      width={16}
      height={16}
      viewBox="0 0 12 12"
      shapeRendering="crispEdges"
      className="block shrink-0 drop-shadow-[2px_2px_0px_#000000]"
      aria-hidden="true"
    >
      <rect x="4" y="3" width="4" height="6" fill="#ffd966" />
      <rect x="3" y="4" width="6" height="4" fill="#ffe885" />
      <rect x="5" y="1" width="2" height="1" fill="#ffd966" />
      <rect x="5" y="10" width="2" height="1" fill="#ffd966" />
      <rect x="1" y="5" width="1" height="2" fill="#ffd966" />
      <rect x="10" y="5" width="1" height="2" fill="#ffd966" />
    </svg>
  );
});

const PixelSeasonIcon: React.FC<{ season: SeasonId }> = React.memo(({ season }) => {
  if (season === 'spring') {
    return (
      <svg
        width={14}
        height={14}
        viewBox="0 0 12 12"
        shapeRendering="crispEdges"
        className="block shrink-0 drop-shadow-[2px_2px_0px_#000000]"
        aria-hidden="true"
      >
        <rect x="4" y="1" width="4" height="2" fill="#ffb8d9" />
        <rect x="1" y="4" width="2" height="4" fill="#ffb8d9" />
        <rect x="9" y="4" width="2" height="4" fill="#ffb8d9" />
        <rect x="4" y="7" width="4" height="2" fill="#ffb8d9" />
        <rect x="4" y="4" width="4" height="3" fill="#ffe67a" />
        <rect x="5" y="9" width="2" height="3" fill="#7be07b" />
      </svg>
    );
  }
  if (season === 'summer') {
    return (
      <svg
        width={14}
        height={14}
        viewBox="0 0 12 12"
        shapeRendering="crispEdges"
        className="block shrink-0 drop-shadow-[2px_2px_0px_#000000]"
        aria-hidden="true"
      >
        <rect x="4" y="3" width="4" height="6" fill="#ffd23f" />
        <rect x="3" y="4" width="6" height="4" fill="#ffe885" />
        <rect x="5" y="1" width="2" height="1" fill="#ffd23f" />
        <rect x="5" y="10" width="2" height="1" fill="#ffd23f" />
        <rect x="1" y="5" width="1" height="2" fill="#ffd23f" />
        <rect x="10" y="5" width="1" height="2" fill="#ffd23f" />
      </svg>
    );
  }
  if (season === 'autumn') {
    return (
      <svg
        width={14}
        height={14}
        viewBox="0 0 12 12"
        shapeRendering="crispEdges"
        className="block shrink-0 drop-shadow-[2px_2px_0px_#000000]"
        aria-hidden="true"
      >
        <rect x="5" y="1" width="2" height="2" fill="#e87a38" />
        <rect x="3" y="3" width="6" height="3" fill="#d95f2b" />
        <rect x="2" y="5" width="8" height="2" fill="#f09a43" />
        <rect x="4" y="7" width="4" height="2" fill="#c94b24" />
        <rect x="5" y="9" width="2" height="2" fill="#8f4f2b" />
      </svg>
    );
  }
  return (
    <svg
      width={14}
      height={14}
      viewBox="0 0 12 12"
      shapeRendering="crispEdges"
      className="block shrink-0 drop-shadow-[2px_2px_0px_#000000]"
      aria-hidden="true"
    >
      <rect x="5" y="1" width="2" height="10" fill="#d6f0ff" />
      <rect x="1" y="5" width="10" height="2" fill="#d6f0ff" />
      <rect x="3" y="3" width="6" height="1" fill="#ffffff" />
      <rect x="3" y="8" width="6" height="1" fill="#ffffff" />
    </svg>
  );
});

const GameHudInner: React.FC<GameHudProps> = ({
  hud,
  keybinds = DEFAULT_KEYBINDS,
  onOpenAchievements,
  onTogglePause,
  onToggleOverlay,
  onToggleWateringCan,
  onToggleCarryBox,
  onUnequipHands,
  onUseOilFlask,
  onUseSoundFlask,
  onUseFairySweet,
  onUseSprintTonic,
  onUseHotTea,
  onUseWarmElixir,
  onUnequipRaincoat,
  onUnequipMushroomCoat,
  onTogglePolaroid,
  onShootPolaroid,
  onReloadPolaroid,
  onEquipPolaroidFilm,
  onAdjustPolaroidZoom,
  onToggleBestiary,
  onBestiaryPrevPage,
  onBestiaryNextPage,
  onBestiaryIndex,
  onBestiaryJumpToSpread,
  onBestiaryCloseBook,
  onToggleRecipeBook,
  onRecipeBookPrevPage,
  onRecipeBookNextPage,
  onRecipeBookIndex,
  onRecipeBookJumpToSpread,
  onRecipeBookCloseBook,
  onRequestLock,
  onSkipWakeCutscene,
}) => {
  const lang = hud.settings.language;
  const en = lang === 'en';

  const totalPackedBoxes = Object.values(hud.packedBoxes).reduce((a, b) => a + b, 0);
  const totalLoosePotions = (Object.values(hud.craftedPotions) as number[]).reduce(
    (a, b) => a + b,
    0
  );
  const activeContractIds =
    hud.activeContractOrderIds && hud.activeContractOrderIds.length > 0
      ? hud.activeContractOrderIds
      : hud.activeContractOrderId
      ? [hud.activeContractOrderId]
      : [];
  const activeContracts = activeContractIds
    .map((id) => hud.deliveries.find((d) => d.id === id && !d.delivered) ?? null)
    .filter((d): d is NonNullable<typeof d> => d !== null);
  const maxContracts = getMaxActiveParcels(hud.upgrades);
  const urgentContracts = activeContracts.filter((c) => c.tag === 'entrega urgente');
  const inCabinForWeather =
    Math.hypot(hud.playerX - CABIN_CENTER.x, hud.playerZ - CABIN_CENTER.z) < 4.5;
  const weatherTemp = computeHudWeatherTemperature(
    {
      hourFloat: hud.hourFloat,
      weatherState: hud.weatherState,
      rainIntensity: hud.rainIntensity,
      snowIntensity: hud.snowIntensity,
      season: hud.season,
      inCrossroadsFog: hud.inCrossroadsFog,
      inCabin: inCabinForWeather,
      cabinHearthLit: hud.cabinHearthLit,
      nearCampfire: hud.nearCampfire,
      coldImmunityTimer: hud.coldImmunityTimer,
      wearingMushroomCoat: hud.wearingMushroomCoat,
      wearingRaincoat: hud.wearingRaincoat,
    },
    lang
  );
  const tutorialView = hud.tutorialDayView;
  const [tutorialCollapsed, setTutorialCollapsed] = useState(false);
  const carriedList = hud.carriedParcels ?? [];
  const handParcel =
    carriedList.find((p) => p.slot === 'hand') ??
    carriedList[0] ??
    null;
  const rackParcels = carriedList.filter((p) => p.slot === 'rack');
  const activeParcelOrder = handParcel
    ? hud.deliveries.find((d) => d.id === handParcel.orderId) ?? null
    : hud.activeParcelTownId
    ? hud.deliveries.find((d) => d.townId === hud.activeParcelTownId) ?? null
    : null;
  const isTouch = hud.activeControlMode === 'touch';
  const showBottomHints = hud.settings.bottomHudHintsEnabled !== false;
  const keyTag = (tag: string) => (isTouch ? '' : `${tag} `);
  const modalOpen =
    hud.activeStation !== 'none' ||
    hud.activeDialogue !== null ||
    hud.activeOverlay !== 'none' ||
    hud.backpackOpen;

  const baseMaxHealth = Math.max(1, hud.baseMaxHealth || hud.maxHealth || 100);
  const healthCapPct = Math.max(10, Math.min(100, (hud.maxHealth / baseMaxHealth) * 100));
  const rawHealthPct = (hud.health / baseMaxHealth) * 100;
  const healthPct = Number.isFinite(rawHealthPct)
    ? Math.max(0, Math.min(healthCapPct, rawHealthPct))
    : 0;
  const [displayedHealthPct, setDisplayedHealthPct] = useState(healthPct);
  const displayedHealthRef = useRef(healthPct);

  useEffect(() => {
    const startPct = displayedHealthRef.current;
    if (healthPct <= startPct) {
      displayedHealthRef.current = healthPct;
      if (Math.abs(healthPct - startPct) > 1e-4) {
        setDisplayedHealthPct(healthPct);
      }
      return;
    }

    let rafId = 0;
    const durationMs = 460;
    const startTime = performance.now();

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = startPct + (healthPct - startPct) * eased;
      displayedHealthRef.current = next;
      setDisplayedHealthPct(next);
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [healthPct]);

  const baseMaxStamina = Math.max(1, hud.baseMaxStamina || hud.maxStamina || 100);
  const staminaCapPct = Math.max(10, Math.min(100, (hud.maxStamina / baseMaxStamina) * 100));
  const staminaPct = Math.max(
    0,
    Math.min(staminaCapPct, (hud.stamina / baseMaxStamina) * 100)
  );
  const coldHealthPenaltyPct = Math.max(0, Math.round(100 - healthCapPct));
  const coldStaminaPenaltyPct = Math.max(0, Math.round(100 - staminaCapPct));
  const oilRatio = Math.max(0, Math.min(1, hud.lanternOil / Math.max(1, hud.maxLanternOil)));
  const oilPct = Math.round(oilRatio * 100);

  if (hud.mirrorFocusActive) {
    return null;
  }
  if (hud.narrativeCutscene?.active && !hud.wakeCutscene.active) {
    return null;
  }

  if (hud.wakeCutscene.active) {
    const {
      phase,
      eyelidOpen,
      wakeLightBoost,
      fadeInAlpha,
      breathingOffset,
    } = hud.wakeCutscene;
    const steppedOpen = Math.round(Math.max(0, Math.min(1, eyelidOpen)) * 20) / 20;
    const isSleeping = phase === 'sleeping';
    const shutterHeightPct = isSleeping
      ? 50
      : Math.round((1 - steppedOpen) * 50 * 10) / 10;
    const closedMaskOpacity = isSleeping
      ? Math.round((0.88 - breathingOffset * 0.1) * 100) / 100
      : Math.round((1 - steppedOpen) * 0.78 * 100) / 100;
    const glowOpacity =
      Math.round(Math.max(0, Math.min(1, wakeLightBoost)) * 0.36 * 100) / 100;
    const veilOpacity =
      Math.round(Math.max(0, Math.min(1, fadeInAlpha)) * 100) / 100;

    return (
      <div
        className={`${hud.narrativeCutscene?.active ? 'pointer-events-none' : 'pointer-events-auto cursor-pointer'} fixed inset-0 z-20 flex flex-col justify-between select-none`}
        role="button"
        tabIndex={0}
        aria-label={en ? 'Skip intro cutscene' : 'Pular cena inicial'}
        onClick={(e) => {
          e.stopPropagation();
          onSkipWakeCutscene();
        }}
        onKeyDown={(e) => {
          if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') {
            e.preventDefault();
            onSkipWakeCutscene();
          }
        }}
      >
        {/* Top & bottom first-person PS1 pixel-art eyelid shutters */}
        <div
          className="pointer-events-none fixed inset-x-0 top-0 z-20 border-b-2 border-[#2a170b] bg-[#0b0603]"
          style={{ height: `${shutterHeightPct}%` }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none fixed inset-x-0 bottom-0 z-20 border-t-2 border-[#2a170b] bg-[#0b0603]"
          style={{ height: `${shutterHeightPct}%` }}
          aria-hidden="true"
        />

        {/* Subtle closed-eyelid / blink shadow + calm breathing glow while sleeping */}
        {closedMaskOpacity > 0.01 && (
          <div
            className="pointer-events-none fixed inset-0 z-10"
            style={{
              opacity: closedMaskOpacity,
              background: isSleeping
                ? 'radial-gradient(ellipse at center, rgba(46, 26, 12, 0.92) 0%, rgba(11, 6, 3, 0.98) 72%)'
                : '#0b0603',
            }}
            aria-hidden="true"
          />
        )}

        {/* Warm daylight entering as the player blinks twice and wakes up */}
        {glowOpacity > 0.01 && (
          <div
            className="pointer-events-none fixed inset-0 z-10"
            style={{
              opacity: glowOpacity,
              background:
                'radial-gradient(ellipse at center, rgba(255, 224, 148, 0.72) 0%, rgba(255, 184, 88, 0.24) 55%, rgba(18, 11, 6, 0) 85%)',
            }}
            aria-hidden="true"
          />
        )}

        {/* Initial fade-in from title screen */}
        {veilOpacity > 0.01 && (
          <div
            className="pointer-events-none fixed inset-0 z-30 bg-[#0b0603]"
            style={{ opacity: veilOpacity }}
            aria-hidden="true"
          />
        )}

        <div />

        {/* Unobtrusive pixel-art skip prompt */}
        <div className="relative z-30 mb-6 flex justify-center px-4 sm:mb-8">
          <span className="ps1-hud-text text-sm font-bold tracking-wide text-white/95 sm:text-base">
            {isTouch
              ? en
                ? 'Tap screen to skip'
                : 'Toque na tela para pular'
              : en
              ? '[Space / E] Skip'
              : '[Espaço / E] Pular'}
          </span>
        </div>
      </div>
    );
  }

  if (hud.jumpscare.active) {
    const phraseSlots = [
      'left-[8%] top-[12%] -rotate-6 text-2xl sm:text-3xl text-white',
      'right-[9%] top-[15%] rotate-6 text-2xl sm:text-4xl text-[#ffd0d6]',
      'left-[12%] bottom-[16%] rotate-3 text-3xl sm:text-4xl text-white',
      'right-[10%] bottom-[14%] -rotate-3 text-2xl sm:text-3xl text-[#ff8f9b]',
      'left-[24%] top-[7%] rotate-2 text-xl sm:text-2xl text-white',
      'right-[22%] bottom-[9%] -rotate-6 text-2xl sm:text-3xl text-[#ffd0d6]',
      'left-[4%] top-[44%] -rotate-12 text-2xl sm:text-3xl text-[#ff8f9b]',
      'right-[4%] top-[48%] rotate-12 text-2xl sm:text-3xl text-white',
      'left-[18%] top-[28%] rotate-3 text-xl sm:text-2xl text-[#ffd0d6]',
      'right-[17%] top-[30%] -rotate-6 text-xl sm:text-2xl text-white',
      'left-[16%] bottom-[32%] -rotate-3 text-2xl sm:text-3xl text-white',
      'right-[18%] bottom-[30%] rotate-6 text-2xl sm:text-3xl text-[#ff8f9b]',
      'left-[36%] top-[6%] -rotate-2 text-2xl sm:text-3xl text-white',
      'left-[34%] bottom-[7%] rotate-3 text-2xl sm:text-4xl text-[#ffd0d6]',
      'left-[5%] top-[23%] rotate-6 text-lg sm:text-2xl text-white',
      'right-[6%] top-[67%] -rotate-6 text-xl sm:text-3xl text-[#ff8f9b]',
      'left-[6%] bottom-[26%] rotate-12 text-lg sm:text-2xl text-[#ffd0d6]',
      'right-[6%] top-[26%] -rotate-12 text-lg sm:text-2xl text-white',
      'left-[29%] top-[19%] rotate-1 text-xl sm:text-3xl text-[#ff8f9b]',
      'right-[28%] top-[21%] -rotate-2 text-xl sm:text-3xl text-white',
      'left-[28%] bottom-[22%] -rotate-3 text-xl sm:text-2xl text-[#ffd0d6]',
      'right-[28%] bottom-[21%] rotate-2 text-xl sm:text-3xl text-white',
      'left-[44%] top-[14%] rotate-3 text-2xl sm:text-3xl text-[#ff8f9b]',
      'left-[40%] bottom-[16%] -rotate-3 text-2xl sm:text-3xl text-white',
      'left-[12%] top-[58%] -rotate-6 text-xl sm:text-2xl text-[#ffd0d6]',
      'right-[14%] top-[58%] rotate-6 text-xl sm:text-2xl text-white',
      'left-[39%] top-[80%] rotate-2 text-2xl sm:text-4xl text-[#ff8f9b]',
      'left-[38%] top-[3%] -rotate-3 text-2xl sm:text-4xl text-white',
    ];
    const primaryPhrase = getStalkerPrimaryPhrase(lang);
    const phraseVariants = getStalkerJumpscarePhrases(lang);
    const visiblePhrases = phraseSlots.slice(0, Math.max(1, hud.jumpscare.phraseCount));

    return (
      <div
        className="ps1-jumpscare-backdrop pointer-events-auto fixed inset-0 z-50 flex items-center justify-center overflow-hidden select-none"
        role="alert"
        aria-live="assertive"
      >
        <div className="ps1-jumpscare-face relative z-10 h-64 w-64 sm:h-88 sm:w-88">
          <svg
            viewBox="0 0 32 32"
            shapeRendering="crispEdges"
            className="block h-full w-full drop-shadow-[0_0_24px_rgba(255,20,38,0.6)]"
            aria-hidden="true"
          >
            {/* Pale cracked skull/mask */}
            <rect x="6" y="2" width="20" height="28" fill="#170b10" />
            <rect x="4" y="5" width="24" height="22" fill="#170b10" />
            <rect x="7" y="3" width="18" height="25" fill="#d6cdc4" />
            <rect x="5" y="6" width="22" height="19" fill="#c7bdb3" />
            <rect x="9" y="5" width="14" height="8" fill="#e6ddd4" />

            {/* Fracture lines */}
            <rect x="15" y="3" width="1" height="5" fill="#3a232b" />
            <rect x="16" y="7" width="2" height="1" fill="#3a232b" />
            <rect x="8" y="8" width="3" height="1" fill="#4f323b" />
            <rect x="21" y="9" width="3" height="1" fill="#4f323b" />

            {/* Deep hollow eye sockets & glowing crimson pinprick pupils */}
            <rect x="7" y="10" width="7" height="6" fill="#090306" />
            <rect x="18" y="10" width="7" height="6" fill="#090306" />
            <rect x="10" y="12" width="2" height="2" fill="#ff1e2d" />
            <rect x="20" y="12" width="2" height="2" fill="#ff1e2d" />
            <rect x="10" y="12" width="1" height="1" fill="#ffffff" />
            <rect x="20" y="12" width="1" height="1" fill="#ffffff" />

            {/* Dark weeping tear streaks */}
            <rect x="9" y="16" width="2" height="10" fill="#1b070e" />
            <rect x="11" y="16" width="1" height="7" fill="#3b0c1b" />
            <rect x="21" y="16" width="2" height="10" fill="#1b070e" />
            <rect x="20" y="16" width="1" height="7" fill="#3b0c1b" />

            {/* Gaping howling jaw with jagged bone teeth */}
            <rect x="10" y="19" width="12" height="9" fill="#070204" />
            <rect x="11" y="19" width="2" height="2" fill="#e8dfd6" />
            <rect x="15" y="19" width="2" height="2" fill="#e8dfd6" />
            <rect x="19" y="19" width="2" height="2" fill="#e8dfd6" />
            <rect x="12" y="26" width="2" height="2" fill="#d6cdc4" />
            <rect x="16" y="26" width="2" height="2" fill="#d6cdc4" />
            <rect x="20" y="26" width="1" height="2" fill="#d6cdc4" />
          </svg>
        </div>

        {visiblePhrases.map((slotClass, idx) => (
          <span
            key={idx}
            className={`pointer-events-none fixed z-20 font-['Silkscreen',monospace] font-bold tracking-tight ${
              idx % 2 === 0 ? 'ps1-jumpscare-phrase-a' : 'ps1-jumpscare-phrase-b'
            } ${slotClass}`}
          >
            {idx === 0
              ? primaryPhrase
              : phraseVariants[(idx - 1) % phraseVariants.length] ?? primaryPhrase}
          </span>
        ))}
      </div>
    );
  }

  if (hud.roadGiantBlackout) {
    return (
      <div
        className="pointer-events-auto fixed inset-0 z-[100] bg-black select-none"
        aria-hidden="true"
      />
    );
  }

  const lensDef = getCameraZoomBounds(
    hud.upgrades.cameraLensLevel,
    hud.upgrades.cameraWideAngleLevel
  );
  const lensName = getCameraLensDisplayName(
    hud.upgrades.cameraLensLevel,
    hud.upgrades.cameraWideAngleLevel,
    lang,
    lensDef.name
  );

  const parcelShortTown = activeParcelOrder
    ? getTownName(activeParcelOrder.townId, lang, activeParcelOrder.townName).split(' ')[0]
    : null;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 sm:p-6">
      {hud.roadGiantWarning && (
        <div
          className="pointer-events-none fixed inset-x-0 top-[20%] z-[70] flex justify-center px-4 select-none"
          role="alert"
          aria-live="assertive"
        >
          <span className="font-pixel ps1-giant-warning-shake text-center text-3xl font-bold tracking-[0.14em] text-[#ff2626] sm:text-5xl">
            {en ? 'DO NOT MOVE' : 'NÃO SE MEXA'}
          </span>
        </div>
      )}
      {hud.polaroidFlashAlpha > 0.01 && (
        <div
          className="pointer-events-none fixed inset-0 z-40 bg-[#fffef5]"
          style={{ opacity: hud.polaroidFlashAlpha }}
          aria-hidden="true"
        />
      )}
      {/* Nova interface clássica do Visor Óptico Polaroid (alinhada à estética pixel/PS1 do jogo) */}
      {hud.polaroidViewfinderActive && !modalOpen && (() => {
        const packCapacity = hud.polaroidFilmMax || 10;
        const filmRemaining = Math.max(0, Math.min(packCapacity, hud.polaroidFilmRemaining));
        const outOfFilm = filmRemaining <= 0;
        const lowFilm = filmRemaining > 0 && filmRemaining <= 3;
        const flashReady = !hud.polaroidDeveloping && !hud.polaroidReloading && !outOfFilm;
        const canReload = filmRemaining < packCapacity && hud.polaroidFilmCartridges > 0;
        return (
          <div
            className="ps1-polaroid-viewfinder-enter pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-between p-4 sm:p-8"
            aria-label={en ? 'Polaroid Camera Viewfinder' : 'Visor da Câmera Polaroid'}
          >
            {/* Vinheta óptica retrô nas bordas sem blur sobre o WebGL */}
            <div
              className="polaroid-viewfinder-vignette pointer-events-none fixed inset-0"
              aria-hidden="true"
            />

            {/* Barra superior do visor: Status do Flash, Lente/Zoom e Contador de Poses */}
            <div className="ps1-hud-text relative z-10 mt-12 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 border-2 border-[#e6dcc6]/85 bg-[#191512]/90 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-[#f5ecd8] shadow-[2px_2px_0px_#000000] sm:mt-14 sm:text-sm">
              <span
                className={`inline-flex items-center gap-1.5 ${
                  outOfFilm
                    ? 'text-[#ff7a7a]'
                    : flashReady
                    ? 'text-[#68e884]'
                    : 'text-[#ffd166]'
                }`}
              >
                <svg
                  width="12"
                  height="14"
                  viewBox="0 0 12 14"
                  shapeRendering="crispEdges"
                  aria-hidden="true"
                >
                  <rect x="6" y="0" width="4" height="2" fill="currentColor" />
                  <rect x="4" y="2" width="4" height="2" fill="currentColor" />
                  <rect x="2" y="4" width="6" height="2" fill="currentColor" />
                  <rect x="1" y="6" width="9" height="2" fill="currentColor" />
                  <rect x="5" y="8" width="4" height="2" fill="currentColor" />
                  <rect x="3" y="10" width="4" height="2" fill="currentColor" />
                  <rect x="2" y="12" width="3" height="2" fill="currentColor" />
                </svg>
                <span>
                  {outOfFilm
                    ? en
                      ? 'NO FILM'
                      : 'SEM FILME'
                    : flashReady
                    ? en
                      ? 'FLASH READY'
                      : 'FLASH PRONTO'
                    : en
                    ? 'CHARGING'
                    : 'CARREGANDO'}
                </span>
              </span>

              <span aria-hidden="true" className="text-[#f5ecd8]/50">
                ·
              </span>

              <span className="text-[#ffe885]">
                {lensName} · x{hud.polaroidZoom.toFixed(1)}
              </span>

              <span aria-hidden="true" className="text-[#f5ecd8]/50">
                ·
              </span>

              <span
                className={`inline-flex items-center gap-1.5 ${
                  outOfFilm
                    ? 'text-[#ff7a7a]'
                    : lowFilm
                    ? 'text-[#ffd166]'
                    : 'text-[#f5ecd8]'
                }`}
              >
                <svg
                  width="14"
                  height="12"
                  viewBox="0 0 14 12"
                  shapeRendering="crispEdges"
                  aria-hidden="true"
                >
                  <rect x="0" y="0" width="14" height="12" fill="#e6dcc6" />
                  <rect x="2" y="2" width="10" height="6" fill="#202a2e" />
                  <rect x="2" y="9" width="10" height="2" fill="#c9bea6" />
                </svg>
                <span>
                  {en ? 'POSES' : 'POSES'} {String(filmRemaining).padStart(2, '0')}/{packCapacity}
                  {hud.polaroidFilmCartridges > 0 ? ` (+${hud.polaroidFilmCartridges})` : ''}
                </span>
              </span>
            </div>

            {/* Janela central do visor óptico Polaroid com marcas de corte, faixa arco-íris e retículo de foco */}
            <div
              className="pointer-events-none relative z-10 flex h-[54vh] w-[min(78vw,66vh)] items-center justify-center border-2 border-[#e6dcc6]/85 shadow-[inset_0_0_0_2px_rgba(12,10,8,0.85),0_0_0_200vmax_rgba(8,6,4,0.44)]"
              aria-hidden="true"
            >
              {/* Marcas de enquadramento (crop marks) reforçadas nos 4 cantos */}
              <span className="absolute -left-1 -top-1 h-6 w-6 border-l-4 border-t-4 border-[#fff6e0]" />
              <span className="absolute -right-1 -top-1 h-6 w-6 border-r-4 border-t-4 border-[#fff6e0]" />
              <span className="absolute -bottom-1 -left-1 h-6 w-6 border-b-4 border-l-4 border-[#fff6e0]" />
              <span className="absolute -bottom-1 -right-1 h-6 w-6 border-b-4 border-r-4 border-[#fff6e0]" />

              {/* Guias discretas de enquadramento nas bordas médias */}
              <span className="absolute left-1/2 top-1 h-2 w-0.5 -translate-x-1/2 bg-[#fff6e0]/70" />
              <span className="absolute bottom-1 left-1/2 h-2 w-0.5 -translate-x-1/2 bg-[#fff6e0]/70" />
              <span className="absolute left-1 top-1/2 h-0.5 w-2 -translate-y-1/2 bg-[#fff6e0]/70" />
              <span className="absolute right-1 top-1/2 h-0.5 w-2 -translate-y-1/2 bg-[#fff6e0]/70" />

              {/* Clássica faixa arco-íris minimalista Polaroid no canto inferior esquerdo da moldura */}
              <div className="absolute bottom-2 left-2.5 flex items-center gap-1 border border-[#14110e] bg-[#191512]/90 px-1.5 py-1 shadow-[2px_2px_0px_#000000]">
                <span className="flex h-3 overflow-hidden border border-[#14110e]">
                  <span className="w-1 bg-[#e03e2d]" />
                  <span className="w-1 bg-[#eb8c26]" />
                  <span className="w-1 bg-[#e8c630]" />
                  <span className="w-1 bg-[#4ea658]" />
                  <span className="w-1 bg-[#3a78c2]" />
                </span>
                <span className="font-pixel text-[10px] font-bold leading-none tracking-wider text-[#f5ecd8]">
                  INSTANT
                </span>
              </div>

              {/* Zoom range discreto no canto inferior direito */}
              <div className="font-pixel ps1-hud-text absolute bottom-2 right-2.5 text-[11px] font-bold tracking-wider text-[#f5ecd8]/90">
                {hud.polaroidMinZoom.toFixed(1)}x–{hud.polaroidMaxZoom.toFixed(1)}x
              </div>

              {/* Retículo central de foco retrô (anel quadriculado discreto + mira '+') */}
              <div className="relative flex items-center justify-center">
                <span className="absolute -left-5 -top-5 h-2.5 w-2.5 border-l-2 border-t-2 border-[#ffe885]/85 shadow-[1px_1px_0px_#000000]" />
                <span className="absolute -right-5 -top-5 h-2.5 w-2.5 border-r-2 border-t-2 border-[#ffe885]/85 shadow-[1px_1px_0px_#000000]" />
                <span className="absolute -bottom-5 -left-5 h-2.5 w-2.5 border-b-2 border-l-2 border-[#ffe885]/85 shadow-[1px_1px_0px_#000000]" />
                <span className="absolute -bottom-5 -right-5 h-2.5 w-2.5 border-b-2 border-r-2 border-[#ffe885]/85 shadow-[1px_1px_0px_#000000]" />
                <span className="h-0.5 w-5 bg-[#fff6e0] shadow-[1px_1px_0px_#000000]" />
                <span className="absolute h-5 w-0.5 bg-[#fff6e0] shadow-[1px_1px_0px_#000000]" />
              </div>
            </div>

            {/* Barra de disparo, recarga, zoom e saída do visor */}
            <div className="pointer-events-auto relative z-10 mb-20 flex flex-wrap items-center justify-center gap-2 sm:mb-16">
              <button
                type="button"
                tabIndex={-1}
                disabled={hud.polaroidZoom <= hud.polaroidMinZoom + 0.01}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onAdjustPolaroidZoom(-1);
                }}
                className="ps1-hud-btn cursor-pointer border-2 border-[#e6dcc6]/90 bg-[#191512]/85 px-2.5 py-1 text-sm font-bold text-[#f5ecd8] shadow-[2px_2px_0px_#000000] disabled:opacity-45"
              >
                - Zoom
              </button>
              <button
                type="button"
                tabIndex={-1}
                disabled={hud.polaroidZoom >= hud.polaroidMaxZoom - 0.01}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onAdjustPolaroidZoom(1);
                }}
                className="ps1-hud-btn cursor-pointer border-2 border-[#e6dcc6]/90 bg-[#191512]/85 px-2.5 py-1 text-sm font-bold text-[#f5ecd8] shadow-[2px_2px_0px_#000000] disabled:opacity-45"
              >
                + Zoom
              </button>
              {canReload && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onReloadPolaroid();
                  }}
                  className={`ps1-hud-btn cursor-pointer border-2 px-3 py-1 text-sm font-bold shadow-[2px_2px_0px_#000000] ${
                    outOfFilm
                      ? 'border-[#68e884] bg-[#16361f]/95 text-[#9effb5]'
                      : 'border-[#e6dcc6]/90 bg-[#191512]/85 text-[#f5ecd8]'
                  }`}
                >
                  {isTouch
                    ? `${en ? 'Reload' : 'Recarregar'} (${hud.polaroidFilmCartridges})`
                    : `${en ? '[R] Reload' : '[R] Recarregar'} (${hud.polaroidFilmCartridges})`}
                </button>
              )}
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onShootPolaroid();
                }}
                className={`ps1-hud-btn cursor-pointer border-2 px-3.5 py-1 text-sm font-bold shadow-[2px_2px_0px_#000000] ${
                  outOfFilm
                    ? 'border-[#ff7a7a] bg-[#361414]/95 text-[#ffb3b3]'
                    : 'border-[#ffe885] bg-[#241b13]/95 text-[#ffe885]'
                }`}
              >
                {outOfFilm
                  ? en
                    ? 'Out of Film (0/10)'
                    : 'Sem Filme (0/10)'
                  : isTouch
                  ? en
                    ? 'Snap'
                    : 'Fotografar'
                  : en
                  ? '[Click] Snap'
                  : '[Clique] Fotografar'}
              </button>
              <span className="ps1-hud-text px-2 text-xs font-bold text-[#f5ecd8] sm:text-sm">
                {isTouch
                  ? en
                    ? 'Tap Camera to put away'
                    : 'Toque em Câmera para guardar'
                  : canReload
                  ? en
                    ? '[R] Reload · [Scroll] Zoom · [X] Put Away'
                    : '[R] Recarregar · [Scroll] Zoom · [X] Guardar'
                  : en
                  ? '[Scroll] Zoom · [X] Put Away'
                  : '[Scroll] Zoom · [X] Guardar'}
              </span>
            </div>
          </div>
        );
      })()}
      {hud.healAnimActive && <PixelHealingFlaskFpp key={hud.healAnimId} />}
      {hud.sneezeAnimActive && (
        <div
          key={hud.sneezeAnimId}
          className="ps1-sneeze-popup pointer-events-none fixed left-1/2 top-[35%] z-25 flex -translate-x-1/2 flex-col items-center"
          aria-live="polite"
        >
          <span className="ps1-hud-text text-xl font-bold tracking-wider text-[#e3f5ff] sm:text-2xl">
            {en ? 'Achoo!' : 'Atchim!'}
          </span>
          <div className="relative mt-1 h-4 w-20" aria-hidden="true">
            <span className="ps1-sneeze-drop-l absolute left-5 top-0 h-1.5 w-1.5 bg-[#d9f4ff] shadow-[1px_1px_0px_#000000]" />
            <span className="ps1-sneeze-drop-r absolute right-5 top-0 h-1.5 w-1.5 bg-[#ffffff] shadow-[1px_1px_0px_#000000]" />
            <span className="ps1-sneeze-drop-l absolute left-8 top-1 h-1 w-1 bg-[#9cd9ff] shadow-[1px_1px_0px_#000000]" />
            <span className="ps1-sneeze-drop-r absolute right-8 top-1 h-1 w-1 bg-[#d9f4ff] shadow-[1px_1px_0px_#000000]" />
          </div>
        </div>
      )}

      {(hud.isBeingDragged || hud.dragIntensity > 0.05) && (
        <div
          className="vignette-drag-pulse pointer-events-none fixed inset-0 z-20"
          aria-hidden="true"
        />
      )}
      {!hud.isBeingDragged && hud.health < 45 && (
        <div
          className="vignette-low-health pointer-events-none fixed inset-0"
          aria-hidden="true"
        />
      )}
      {hud.soakedIntensity > 0.05 && !hud.wearingRaincoat && (
        <div
          className="vignette-rain-soaked pointer-events-none fixed inset-0 z-[12]"
          style={{ opacity: Math.min(1, 0.35 + hud.soakedIntensity * 0.65) }}
          aria-hidden="true"
        >
          <span className="rain-soaked-drop" style={{ left: '14%', top: '8%', animationDelay: '0ms' }} />
          <span className="rain-soaked-drop" style={{ left: '28%', top: '5%', animationDelay: '280ms' }} />
          <span className="rain-soaked-drop" style={{ left: '47%', top: '11%', animationDelay: '540ms' }} />
          <span className="rain-soaked-drop" style={{ left: '66%', top: '6%', animationDelay: '160ms' }} />
          <span className="rain-soaked-drop" style={{ left: '83%', top: '9%', animationDelay: '410ms' }} />
          <span className="rain-soaked-drop" style={{ left: '22%', top: '72%', animationDelay: '350ms' }} />
          <span className="rain-soaked-drop" style={{ left: '76%', top: '70%', animationDelay: '690ms' }} />
        </div>
      )}
      {hud.wearingRaincoat && (
        <div
          className="raincoat-hood-rim pointer-events-none fixed inset-0 z-[11]"
          aria-hidden="true"
        />
      )}
      {hud.wearingMushroomCoat && !hud.wearingRaincoat && (
        <div
          className="mushroom-coat-hood-rim pointer-events-none fixed inset-0 z-[11]"
          aria-hidden="true"
        />
      )}
      {hud.submergedEye && (
        <div
          className="pointer-events-none fixed inset-0 z-[4] bg-[#0c3a4f]/45 shadow-[inset_0_0_72px_rgba(6,24,42,0.75)]"
          aria-hidden="true"
        />
      )}

      {hud.isBeingDragged && (
        <div className="pointer-events-none fixed inset-x-0 top-16 z-30 flex justify-center px-4">
          <div className="ps1-hud-text text-center text-base">
            <div className="font-bold tracking-wide">
              {(hud.dragMonsterName ?? (en ? 'Creature' : 'Criatura')).toUpperCase()}{' '}
              {en ? 'GRABBED YOU!' : 'AGARROU VOCÊ!'} (
              {Math.round(Math.min(100, Math.max(0, hud.struggleProgress * 100)))}%)
            </div>
            <div className="mt-1 font-bold">
              {adaptControlPromptText(
                en
                  ? '[Mash E repeatedly to break free]'
                  : '[Aperte E repetidamente para se soltar]',
                hud.activeControlMode,
                lang
              )}
            </div>
            <div className="mt-1">
              {adaptControlPromptText(
                en ? '(or Space)' : '(ou Espaço)',
                hud.activeControlMode,
                lang
              )}
            </div>
          </div>
        </div>
      )}

      {/* TOP BAR (Totally Transparent, White Text + Hard Black Shadow) */}
      <div className="flex items-start justify-between gap-6">
        {/* Top-Left: 1. Day/Time -> 2. Weather/Temp -> 3. Urgent Orders (only when active) */}
        <div className="ps1-hud-text flex min-w-0 max-w-[calc(100vw-13rem)] flex-col items-start gap-1.5 text-left sm:max-w-xl lg:max-w-2xl">
          {/* 1. Horário e Dia */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xl font-bold leading-normal">
            <div className="flex items-center gap-2">
              <PixelCelestialIcon hourFloat={hud.hourFloat} day={hud.day} />
              <span>
                {en ? `Day ${hud.day}` : `Dia ${hud.day}`} · {hud.clockText} ·{' '}
                {getTimePhaseLabel(hud.phase, lang)}
              </span>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 text-sm font-bold leading-none ${
                hud.season === 'spring'
                  ? 'text-[#c9f7b5]'
                  : hud.season === 'summer'
                  ? 'text-[#ffe68a]'
                  : hud.season === 'autumn'
                  ? 'text-[#ffbe7b]'
                  : 'text-[#cdeeff]'
              }`}
            >
              <PixelSeasonIcon season={hud.season} />
              <span>{getSeasonLabel(hud.season, lang)}</span>
            </span>
          </div>

          {/* 2. Clima e Temperatura */}
          <div
            className={`flex items-center gap-2 text-base font-bold leading-snug ${
              weatherTemp.tone === 'storm'
                ? 'text-[#b8d8ff]'
                : weatherTemp.tone === 'rain'
                ? 'text-[#9fd6ff]'
                : weatherTemp.tone === 'cold'
                ? 'text-[#bfe6ff]'
                : 'text-white'
            }`}
          >
            <PixelWeatherIcon tone={weatherTemp.tone} />
            <span>
              {weatherTemp.weatherLabel} · {weatherTemp.temperatureC}°C
            </span>
          </div>

          {/* 3. Cronômetro de Pedidos Urgentes (somente quando houver pedido urgente ativo) */}
          {urgentContracts.length > 0 && (
            <div className="flex flex-col items-start gap-1">
              {urgentContracts.map((contract) => {
                const remHours = computeUrgentRemainingHours(contract, hud.hourFloat) ?? 0;
                const countdown = formatUrgentCountdownClock(remHours, lang);
                const isCritical = remHours <= 0.75;
                return (
                  <div
                    key={contract.id}
                    className={`flex items-center gap-2 text-base font-bold leading-snug sm:text-lg ${
                      isCritical ? 'text-[#ff7878]' : 'text-[#ffd67a]'
                    }`}
                  >
                    <span>
                      {urgentContracts.length > 1
                        ? `${en ? 'Urgent' : 'Urgente'} #${contract.orderNumber}`
                        : en
                        ? 'Urgent Order'
                        : 'Pedido Urgente'}
                    </span>
                    <span className="tabular-nums">{countdown}</span>
                  </div>
                );
              })}
            </div>
          )}

          {shouldShowNightRiskHudBlock(hud) && (
            <div className="text-base leading-relaxed">
              {hud.onSafeShortcut
                ? en
                  ? 'Safe Shortcut (Map)'
                  : 'Atalho Seguro (Mapa)'
                : hud.inCrossroadsFog
                ? en
                  ? 'Crossroads Mist'
                  : 'Névoa da Encruzilhada'
                : hud.nightEscalation >= 0.75
                ? en
                  ? 'Critical Night'
                  : 'Noite Crítica'
                : hud.nightEscalation >= 0.4
                ? en
                  ? 'Deep Night'
                  : 'Noite Densa'
                : en
                ? 'Dusk'
                : 'Anoitecer'}
              {hud.nightEscalation > 0.1
                ? ` · ${en ? 'Risk' : 'Risco'} ${Math.round(
                    Math.min(100, hud.nightEscalation * 100)
                  )}%`
                : ''}
            </div>
          )}
          {(hud.nearCampfire || hud.coldImmunityTimer > 0) && (
            <div className="text-sm font-bold leading-snug text-[#ffb86c]">
              {hud.nearCampfire
                ? en
                  ? 'Warming at Campfire · '
                  : 'Aquecendo na Fogueira · '
                : ''}
              {hud.coldImmunityTimer > 0
                ? `${en ? 'Cold Immune' : 'Imune ao Frio'} · ${Math.ceil(
                    hud.coldImmunityTimer
                  )}s`
                : en
                ? 'Cozy warmth'
                : 'Calor reconfortante'}
            </div>
          )}
          {hud.hasRaincoat && hud.wearingRaincoat && (
            <div className="coat-equip-settle flex items-start gap-1.5 text-sm font-bold leading-snug text-[#ffe885]">
              <span className="mt-[2px] inline-flex shrink-0">
                <PixelRaincoatIcon size={15} worn />
              </span>
              <span className="min-w-0 leading-snug">
                <span>
                  {en ? 'Raincoat · Rain Protection' : 'Capa de Chuva · Proteção contra Chuva'}
                </span>
                {!isTouch && (
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onUnequipRaincoat();
                    }}
                    className="ps1-hud-btn pointer-events-auto ml-2 inline cursor-pointer whitespace-nowrap !p-0 align-baseline text-sm font-bold leading-snug text-white"
                  >
                    {`${formatKeyTag(keybinds.removeCoat, lang)} ${en ? 'Remove' : 'Tirar'}`}
                  </button>
                )}
              </span>
            </div>
          )}
          {hud.hasMushroomCoat && hud.wearingMushroomCoat && !hud.wearingRaincoat && (
            <div className="coat-equip-settle flex items-start gap-1.5 text-sm font-bold leading-snug text-[#f6d0a4]">
              <span className="mt-[2px] inline-flex shrink-0">
                <PixelMushroomCoatIcon size={15} worn />
              </span>
              <span className="min-w-0 leading-snug">
                <span>
                  {en ? 'Mushroom Coat · Thermal Warmth' : 'Casaco de Cogumelos · Isolamento Térmico'}
                </span>
                {!isTouch && (
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onUnequipMushroomCoat();
                    }}
                    className="ps1-hud-btn pointer-events-auto ml-2 inline cursor-pointer whitespace-nowrap !p-0 align-baseline text-sm font-bold leading-snug text-white"
                  >
                    {`${formatKeyTag(keybinds.removeCoat, lang)} ${en ? 'Remove' : 'Tirar'}`}
                  </button>
                )}
              </span>
            </div>
          )}
          {hud.hasCold ? (
            <div className="text-sm font-bold leading-snug text-[#bfe6ff]">
              {en ? 'Cold' : 'Resfriado'} (
              {hud.coldNightsRemaining || 1}/3 {en ? 'nights' : 'noites'} · -{coldHealthPenaltyPct}%) ·{' '}
              {hud.consumables.hotTeas > 0
                ? adaptControlPromptText(
                    en ? 'Press [H] to drink Hot Tea' : 'Tome Chá Quente [H]',
                    hud.activeControlMode,
                    lang
                  )
                : en
                ? 'Drink Hot Tea or rest 3 nights'
                : 'Tome Chá Quente ou aguarde curar'}
            </div>
          ) : hud.pendingCold ? (
            <div className="text-sm font-bold leading-snug text-[#ffe885]">
              {en
                ? 'Chill built up · Risk of cold tomorrow'
                : 'Friagem acumulada · Risco de resfriado amanhã'}
            </div>
          ) : hud.coldImmunityTimer <= 0 &&
            !hud.wearingMushroomCoat &&
            ((hud.rainExposure >= 35 && hud.rainIntensity >= 0.15) ||
              (!hud.cabinHearthLit && hud.rainExposure >= 15)) ? (
            <div className="text-sm font-bold leading-snug text-[#d4ecff]">
              {!hud.cabinHearthLit
                ? en
                  ? 'Cabin chill'
                  : 'Frio da cabana'
                : en
                ? 'Rain chill'
                : 'Frio da chuva'}
              : {hud.rainExposure}%
            </div>
          ) : null}
          {!hud.cabinHearthLit && (
            <div className="text-sm font-bold leading-snug text-[#ffd27d]">
              {en
                ? `Hearth out · Cauldron cold · Sticks ${hud.sticksCarried}/${hud.maxCarriedSticks}`
                : `Fogueira apagada · Caldeirão frio · Gravetos ${hud.sticksCarried}/${hud.maxCarriedSticks}`}
            </div>
          )}
        </div>

        {/* Top-Right: Achievements + Pause Button + Bark Coins */}
        <div className="pointer-events-auto flex shrink-0 flex-col items-end gap-1.5">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              tabIndex={-1}
              title={`${en ? 'Achievements' : 'Conquistas'} (${
                hud.achievements.unlockedIds.length
              }/12)`}
              aria-label={en ? 'Achievements' : 'Conquistas'}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenAchievements();
              }}
              className="ps1-hud-btn flex cursor-pointer items-center gap-1 whitespace-nowrap px-1.5 py-0.5 text-sm font-bold text-[#ffd966] hover:scale-105"
            >
              <PixelTrophyIcon
                size={18}
                gold={hud.achievements.unlockedIds.length > 0}
              />
              <span>{hud.achievements.unlockedIds.length}/12</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              title={
                isTouch
                  ? en
                    ? 'Pause'
                    : 'Pausar'
                  : en
                  ? 'Pause [Esc / P]'
                  : 'Pausar [Esc / P]'
              }
              aria-label={en ? 'Pause' : 'Pausar'}
              onClick={(e) => {
                e.currentTarget.blur();
                onTogglePause();
              }}
              className="ps1-hud-btn flex cursor-pointer items-center justify-center p-0.5 hover:scale-105"
            >
              <PixelPauseIcon />
            </button>
          </div>

          <div className="ps1-hud-text flex items-center gap-1.5 text-base font-bold">
            <span className="inline-flex drop-shadow-[2px_2px_0px_#000000]">
              <PixelShopItemIcon id="bark_coin" size={18} />
            </span>
            <span>
              {hud.barkCoins} {en ? 'bark' : 'cascas'}
            </span>
          </div>

          {tutorialView &&
            !modalOpen &&
            !hud.polaroidViewfinderActive &&
            !(hud.holdingBestiary && hud.bestiaryBookPhase !== 'closed') &&
            !(hud.holdingRecipeBook && hud.recipeBookPhase !== 'closed') && (
            tutorialCollapsed ? (
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setTutorialCollapsed(false);
                }}
                className="font-pixel ps1-tutorial-frosted mt-1 cursor-pointer border-2 border-white px-2.5 py-1 text-sm font-bold text-white shadow-[2px_2px_0px_#000000] hover:underline hover:decoration-2 hover:underline-offset-4 focus-visible:outline-none"
              >
                [+] {tutorialView.dayLabel} ({tutorialView.stepNumber}/{tutorialView.totalSteps})
              </button>
            ) : (
              <aside
                aria-label={tutorialView.dayLabel}
                className="font-pixel ps1-tutorial-frosted mt-1 max-w-[280px] border-2 border-white p-2.5 text-left text-white shadow-[2px_2px_0px_#000000] sm:max-w-[320px] sm:p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold leading-none text-white sm:text-sm">
                    {tutorialView.dayLabel} ({tutorialView.stepNumber}/{tutorialView.totalSteps})
                  </span>
                  <button
                    type="button"
                    tabIndex={-1}
                    title={en ? 'Hide tutorial' : 'Ocultar tutorial'}
                    aria-label={en ? 'Hide tutorial' : 'Ocultar tutorial'}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      setTutorialCollapsed(true);
                    }}
                    className="ps1-hud-btn cursor-pointer px-1 text-sm font-bold leading-none text-white"
                  >
                    [–]
                  </button>
                </div>
                <div
                  className="mt-1.5 h-1.5 w-full overflow-hidden border border-white/80 bg-black/45"
                  aria-hidden="true"
                >
                  <div
                    className="h-full bg-[#4ade80] transition-[width] duration-300"
                    style={{
                      width: `${Math.round((tutorialView.stepNumber / tutorialView.totalSteps) * 100)}%`,
                    }}
                  />
                </div>
                <div className="mt-2 flex flex-col gap-1.5">
                  <div className="text-sm font-bold leading-snug text-[#ffe885] sm:text-base">
                    {tutorialView.heading}
                  </div>
                  <p className="whitespace-pre-line text-xs font-normal leading-snug text-white sm:text-sm">
                    {adaptControlPromptText(
                      tutorialView.body,
                      hud.activeControlMode,
                      lang
                    )}
                  </p>
                  {tutorialView.rewardHint && (
                    <div className="text-[11px] font-bold leading-snug text-[#a7f3d0] sm:text-xs">
                      {tutorialView.rewardHint}
                    </div>
                  )}
                </div>
              </aside>
            )
          )}
        </div>
      </div>

      {/* TOP-CENTER: Mounted Flight Controls, Toast & Pointer Lock Prompt */}
      <div className="pointer-events-none fixed inset-x-0 top-4 z-20 flex flex-col items-center gap-1.5 px-4 text-center sm:top-6">
        {hud.isMounted && !hud.isBeingDragged && !isTouch && (
          <div className="ps1-hud-text text-base font-bold leading-snug">
            {`${formatKeyTag(keybinds.mountDismount, lang)} ${en ? 'DISMOUNT' : 'DESMONTAR'} · ${formatKeyTag(keybinds.jump, lang)} ${en ? 'ASCEND' : 'SUBIR'} · [CTRL] ${en ? 'DESCEND' : 'DESCER'}`}
          </div>
        )}
        {hud.isMounted && !hud.isBeingDragged && !hud.dragonflyCanSprint && (
          <div className="ps1-hud-text text-xs font-bold uppercase tracking-wider text-[#ffd166] sm:text-sm">
            {en
              ? `THIRSTY · ${formatKeyTag(keybinds.sprint, lang)} FAST FLIGHT DISABLED — GIVE WATER FROM WELL`
              : `COM SEDE · VOO RÁPIDO ${formatKeyTag(keybinds.sprint, lang)} DESATIVADO — DÊ ÁGUA DO POÇO`}
          </div>
        )}
        {!hud.isMounted && hud.waterZone === 'deep' && !hud.isBeingDragged && !isTouch && (
          <div className="ps1-hud-text text-base font-bold leading-snug text-[#a6ecff]">
            {`${formatKeyTag(keybinds.jump, lang)} ${en ? 'SWIM UP' : 'SUBIR À SUPERFÍCIE'} · [CTRL] ${en ? 'DIVE' : 'MERGULHAR'}`}
          </div>
        )}
        {hud.recentBadgeUnlock && (
          <div
            key={hud.recentBadgeUnlock.unlockSeq}
            className="ps1-tutorial-frosted flex max-w-md items-center gap-3 border-2 border-white px-3.5 py-2 text-left shadow-[2px_2px_0px_#000000]"
            role="status"
            aria-live="polite"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#ffd966] bg-black/55">
              <PixelBadgeIcon id={hud.recentBadgeUnlock.id} unlocked size={26} />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold uppercase tracking-wider text-[#ffd966]">
                {en ? 'Achievement Unlocked' : 'Conquista Desbloqueada'}
              </div>
              <div className="truncate text-sm font-bold text-white">
                {hud.recentBadgeUnlock.title}
              </div>
            </div>
          </div>
        )}
        {hud.bestiaryAlertText && (
          <div
            className="ps1-tutorial-frosted ps1-hud-text border-2 border-white px-4 py-1.5 text-sm font-bold tracking-wide text-[#ffe885] shadow-[2px_2px_0px_#000000] sm:text-base"
            role="status"
            aria-live="polite"
          >
            {hud.bestiaryAlertText} ({hud.bestiaryDiscoveredCount}/{hud.bestiaryTotalCount})
          </div>
        )}
        {hud.animalStealthHintText && (
          <div
            className="ps1-tutorial-frosted ps1-hud-text max-w-xl border-2 border-white px-3.5 py-1.5 text-sm font-bold leading-snug text-[#fff0a8] shadow-[2px_2px_0px_#000000]"
            role="status"
            aria-live="polite"
          >
            {adaptControlPromptText(hud.animalStealthHintText, hud.activeControlMode, lang)}
          </div>
        )}
        {hud.polaroidFilmHintText && (
          <div
            className="ps1-tutorial-frosted ps1-hud-text max-w-xl border-2 border-white px-3.5 py-1.5 text-sm font-bold leading-snug text-[#fff0a8] shadow-[2px_2px_0px_#000000]"
            role="status"
            aria-live="polite"
          >
            {adaptControlPromptText(hud.polaroidFilmHintText, hud.activeControlMode, lang)}
          </div>
        )}
        {hud.toastMessage && (
          <div className="ps1-hud-text max-w-xl text-base font-bold leading-snug">
            {adaptControlPromptText(hud.toastMessage, hud.activeControlMode, lang)}
          </div>
        )}
        {!hud.isPointerLocked &&
          !modalOpen &&
          !isTouch &&
          !(hud.holdingBestiary && hud.bestiaryBookPhase === 'open') &&
          !(hud.holdingRecipeBook && hud.recipeBookPhase === 'open') && (
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onRequestLock();
            }}
            className="ps1-hud-btn pointer-events-auto cursor-pointer text-base font-bold"
          >
            &gt;{' '}
            {en
              ? 'Click screen to lock mouse (or drag / arrow keys)'
              : 'Clique na tela para travar o mouse (ou arraste / setas)'}
          </button>
        )}
      </div>

      {/* CENTER RETICLE & INTERACTION PROMPT (Transparent, White Text + Hard Shadow) */}
      {!hud.backpackOpen &&
        !hud.polaroidViewfinderActive &&
        hud.polaroidEquipPhase === 'stored' &&
        !(hud.holdingBestiary && hud.bestiaryBookPhase === 'open') &&
        !(hud.holdingRecipeBook && hud.recipeBookPhase === 'open') && (
        <div className="pointer-events-none fixed left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center">
          <div
            className={`bg-white shadow-[2px_2px_0px_#000000] transition-transform duration-150 ${
              hud.activePrompt?.available ? 'h-2.5 w-2.5 scale-125' : 'h-1.5 w-1.5'
            }`}
          />
          {hud.activePrompt && (hud.activePrompt.hint || hud.activePrompt.label) && (
            <div className="ps1-hud-text mt-4 flex flex-col items-center gap-0.5 text-center text-base">
              {(hud.activePrompt.hint || hud.activePrompt.label)
                .split('\n')
                .map((line, idx) => (
                  <div key={idx} className="font-bold leading-snug">
                    {rewritePromptKeyHint(
                      adaptControlPromptText(line, hud.activeControlMode, lang),
                      keybinds,
                      lang
                    )}
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* CRISP UI TYPOGRAPHY OVERLAY FOR OPEN 3D BESTIARY BOOK */}
      {hud.holdingBestiary &&
        hud.bestiaryBookPhase === 'open' &&
        !modalOpen &&
        !hud.polaroidViewfinderActive && (
          <BestiaryBookOverlay
            hud={hud}
            onBestiaryPrevPage={onBestiaryPrevPage}
            onBestiaryNextPage={onBestiaryNextPage}
            onBestiaryIndex={onBestiaryIndex}
            onBestiaryJumpToSpread={onBestiaryJumpToSpread}
            onBestiaryCloseBook={onBestiaryCloseBook}
          />
        )}

      {/* CRISP UI TYPOGRAPHY OVERLAY FOR OPEN 3D RECIPE BOOK */}
      {hud.holdingRecipeBook &&
        hud.recipeBookPhase === 'open' &&
        !modalOpen &&
        !hud.polaroidViewfinderActive && (
          <RecipeBookOverlay
            hud={hud}
            onRecipeBookPrevPage={onRecipeBookPrevPage}
            onRecipeBookNextPage={onRecipeBookNextPage}
            onRecipeBookIndex={onRecipeBookIndex}
            onRecipeBookJumpToSpread={onRecipeBookJumpToSpread}
            onRecipeBookCloseBook={onRecipeBookCloseBook}
          />
        )}

      {/* DIEGETIC 3D BOOK PAGE NAVIGATION BAR (Bestiary or Recipe Book) */}
      {(hud.holdingBestiary || hud.holdingRecipeBook) &&
        !modalOpen &&
        !hud.polaroidViewfinderActive &&
        !(
          isTouch &&
          ((hud.holdingBestiary && hud.bestiaryBookPhase === 'open') ||
            (hud.holdingRecipeBook && hud.recipeBookPhase === 'open'))
        ) && (() => {
          const isRecipe = hud.holdingRecipeBook;
          const phase = isRecipe ? hud.recipeBookPhase : hud.bestiaryBookPhase;
          const spread = isRecipe ? hud.recipeBookSpread : hud.bestiaryBookSpread;
          const totalSpreads = isRecipe
            ? hud.recipeBookTotalSpreads
            : hud.bestiaryBookTotalSpreads;
          const onPrev = isRecipe ? onRecipeBookPrevPage : onBestiaryPrevPage;
          const onIndex = isRecipe ? onRecipeBookIndex : onBestiaryIndex;
          const onNext = isRecipe ? onRecipeBookNextPage : onBestiaryNextPage;
          const onClose = isRecipe ? onRecipeBookCloseBook : onBestiaryCloseBook;

          return (
            <div className="pointer-events-auto fixed bottom-16 left-1/2 z-20 flex -translate-x-1/2 flex-wrap items-center justify-center gap-2 sm:bottom-20">
              {phase === 'open' ? (
                <>
                  <button
                    type="button"
                    tabIndex={-1}
                    disabled={spread <= 0}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onPrev();
                    }}
                    className="ps1-hud-btn cursor-pointer border border-white/80 bg-black/55 px-2.5 py-1 text-xs font-bold text-white disabled:opacity-40 sm:text-sm"
                  >
                    {en ? '< Prev. Pg' : '< Pág. Ant.'}
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    disabled={spread === 0}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onIndex();
                    }}
                    className="ps1-hud-btn cursor-pointer border border-white/80 bg-black/55 px-2.5 py-1 text-xs font-bold text-white disabled:opacity-45 sm:text-sm"
                  >
                    {en ? 'Index' : 'Índice'} ({spread}/{totalSpreads - 1})
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    disabled={spread >= totalSpreads - 1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onNext();
                    }}
                    className="ps1-hud-btn cursor-pointer border border-white/80 bg-black/55 px-2.5 py-1 text-xs font-bold text-white disabled:opacity-40 sm:text-sm"
                  >
                    {en ? 'Next Pg >' : 'Próx. Pág. >'}
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onClose();
                    }}
                    className="ps1-hud-btn cursor-pointer border border-[#ffe885]/85 bg-black/55 px-2.5 py-1 text-xs font-bold text-[#ffe885] sm:text-sm"
                  >
                    {en ? 'Close Cover' : 'Fechar Capa'}
                  </button>
                </>
              ) : phase === 'closed' && showBottomHints ? (
                <span className="ps1-hud-text pointer-events-none text-xs font-bold text-white/95 sm:text-sm">
                  {isTouch
                    ? isRecipe
                      ? en
                        ? 'Tap book to open Recipes'
                        : 'Toque no livro para abrir Receitas'
                      : en
                      ? 'Tap book to open Bestiary'
                      : 'Toque no livro para abrir o Bestiário'
                    : isRecipe
                    ? en
                      ? '[Q / Click Book] Open Recipes'
                      : '[Q / Clique no Livro] Abrir Receitas'
                    : en
                    ? '[Z / Click Book] Open Bestiary'
                    : '[Z / Clique no Livro] Abrir Bestiário'}
                </span>
              ) : null}
            </div>
          );
        })()}

      {/* 3D BACKPACK HOVER TOOLTIP & CONTROLS HINT */}
      {hud.backpackOpen && hud.backpackHoveredItem && (
        <div
          className="font-pixel pointer-events-none fixed z-30 -translate-x-1/2 -translate-y-full whitespace-nowrap border-2 border-[#ffe885] bg-black/85 px-2.5 py-1 text-sm font-bold text-[#fff4b8] shadow-[2px_2px_0px_#000000] sm:text-base"
          style={{
            left: `${Math.round(hud.backpackHoveredItem.screenX)}px`,
            top: `${Math.round(hud.backpackHoveredItem.screenY)}px`,
          }}
        >
          {hud.backpackHoveredItem.name}
          {hud.backpackHoveredItem.showCount !== false ? ` (x${hud.backpackHoveredItem.count})` : ''}
        </div>
      )}

      {hud.backpackOpen && showBottomHints && (
        <div className="ps1-hud-text pointer-events-none fixed bottom-24 left-1/2 z-20 max-w-[92vw] -translate-x-1/2 text-center text-xs font-bold sm:whitespace-nowrap sm:text-sm">
          {hud.backpackEmpty
            ? isTouch
              ? en
                ? 'Empty backpack · Tap Backpack to close'
                : 'Mochila vazia · Toque em Mochila para fechar'
              : en
              ? 'Empty backpack · [1 / Esc] Close'
              : 'Mochila vazia · [1 / Esc] Fechar'
            : isTouch
            ? en
              ? 'Tap an item to use or equip · Backpack to close'
              : 'Toque no item para usar ou equipar · Mochila para fechar'
            : en
            ? '[Arrows / WASD] Navigate · [Click / E] Select · [1 / Esc] Close'
            : '[Setas / WASD] Navegar · [Clique / E] Selecionar · [1 / Esc] Fechar'}
        </div>
      )}

      {/* BOTTOM CLUSTER (Totally Transparent, White Text + Hard Shadow) */}
      <div className="flex items-end justify-between gap-6">
        {/* Bottom-Left: Line 1 (Vida Bar) -> Line 2 (Energia Bar) -> Line 3 ([1] Mochila, [2] Lista & [3] Mapa) */}
        <div className="flex flex-col gap-2">
          {/* Linha 1: Barra de Vida */}
          <PixelStatBar
            label={en ? 'Health' : 'Vida'}
            percent={displayedHealthPct}
            capPercent={healthCapPct}
            coldLocked={hud.hasCold && healthCapPct < 99.5}
            capBadgeText={
              hud.hasCold && healthCapPct < 99.5
                ? `${hud.maxHealth}/${Math.round(baseMaxHealth)} (-${coldHealthPenaltyPct}%)`
                : undefined
            }
            tone="health"
            widthClass="w-48 sm:w-56"
          />

          {/* Linha 2: Barra de Energia */}
          <PixelStatBar
            label={en ? 'Stamina' : 'Energia'}
            percent={staminaPct}
            capPercent={staminaCapPct}
            coldLocked={hud.hasCold && staminaCapPct < 99.5}
            capBadgeText={
              hud.hasCold && staminaCapPct < 99.5
                ? `${hud.maxStamina}/${Math.round(baseMaxStamina)} (-${coldStaminaPenaltyPct}%)`
                : undefined
            }
            tone="stamina"
            widthClass="w-36 sm:w-40"
          />

          {/* Linha 3 (Base): [1] Mochila, [2] Lista, [3] Mapa e [Q] Receitas */}
          {showBottomHints && (
            <div className="pointer-events-auto mt-0.5 flex flex-wrap items-center gap-x-4 gap-y-1">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleOverlay('backpack');
                }}
                className={`ps1-hud-btn cursor-pointer text-base font-bold ${
                  hud.backpackOpen ? 'underline decoration-2 underline-offset-4' : ''
                } ${isTouch ? 'py-1' : ''}`}
              >
                {hud.backpackOpen ? '> ' : ''}
                {keyTag(formatKeyTag(keybinds.toggleBackpack, lang))}
                {en ? 'Backpack' : 'Mochila'} ({totalLoosePotions})
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleOverlay('list');
                }}
                className={`ps1-hud-btn cursor-pointer text-base font-bold ${
                  hud.activeOverlay === 'list' ? 'underline decoration-2 underline-offset-4' : ''
                } ${isTouch ? 'py-1' : ''}`}
              >
                {hud.activeOverlay === 'list' ? '> ' : ''}
                {keyTag('[2]')}
                {en ? 'List' : 'Lista'} ({activeContracts.length}/{maxContracts})
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleOverlay('map');
                }}
                className={`ps1-hud-btn cursor-pointer text-base font-bold ${
                  hud.activeOverlay === 'map' ? 'underline decoration-2 underline-offset-4' : ''
                } ${isTouch ? 'py-1' : ''}`}
              >
                {hud.activeOverlay === 'map' ? '> ' : ''}
                {keyTag('[3]')}
                {en ? 'Map' : 'Mapa'}
              </button>
              {hud.hasRecipeBook && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onToggleRecipeBook();
                  }}
                  className={`ps1-hud-btn cursor-pointer text-base font-bold ${
                    hud.holdingRecipeBook
                      ? 'text-[#c8e3b0] underline decoration-2 underline-offset-4'
                      : ''
                  } ${isTouch ? 'py-1' : ''}`}
                >
                  {hud.holdingRecipeBook ? '> ' : ''}
                  {keyTag('[Q]')}
                  {en ? 'Recipes' : 'Receitas'} ({hud.discoveredRecipes.length}/
                  {CAULDRON_RECIPE_BOOK.length})
                </button>
              )}
            </div>
          )}
        </div>

        {/* Bottom-Right: Line 1 (Barra de Óleo) -> Line 2 ([R] Óleo (x/2)) */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5">
          {(hud.sprintBoostTimer > 0 ||
            hud.coldImmunityTimer > 0 ||
            hud.berrySpeedTimer > 0 ||
            hud.berryRegenTimer > 0 ||
            hud.berryJumpTimer > 0) && (
            <div className="flex flex-wrap items-center justify-end gap-3">
              {hud.sprintBoostTimer > 0 && (
                <div className="ps1-hud-text text-base font-bold">
                  {en ? 'Swift Tonic' : 'Tônico Ativo'} {Math.ceil(hud.sprintBoostTimer)}s
                </div>
              )}
              {hud.coldImmunityTimer > 0 && (
                <div className="ps1-hud-text text-base font-bold text-[#ffb86c]">
                  {en ? 'Cold Immune' : 'Imune ao Frio'} {Math.ceil(hud.coldImmunityTimer)}s
                </div>
              )}
              {hud.berrySpeedTimer > 0 && (
                <div className="ps1-hud-text text-base font-bold text-[#8ff2ff]">
                  {en ? 'Berry Sprint' : 'Fruta Veloz'} {Math.ceil(hud.berrySpeedTimer)}s
                </div>
              )}
              {hud.berryRegenTimer > 0 && (
                <div className="ps1-hud-text text-base font-bold text-[#ff94a8]">
                  {en ? 'Berry Vigor' : 'Vigor Frutal'} {Math.ceil(hud.berryRegenTimer)}s
                </div>
              )}
              {hud.berryJumpTimer > 0 && (
                <div className="ps1-hud-text text-base font-bold text-[#ffe885]">
                  {en ? 'Berry Leap' : 'Salto Frutal'} {Math.ceil(hud.berryJumpTimer)}s
                </div>
              )}
            </div>
          )}

          {(hud.carryingPurchasedOilBarrel ||
            (showBottomHints &&
              (hud.consumables.soundFlasks > 0 ||
                hud.consumables.fairySweets > 0 ||
                hud.consumables.sprintTonics > 0 ||
                hud.consumables.hotTeas > 0 ||
                hud.consumables.warmElixirs > 0 ||
                hud.polaroidFilmCartridges > 0 ||
                hud.hasWateringCan ||
                hud.hasPolaroidCamera ||
                hud.hasBestiaryKit ||
                hud.leftHandItem !== 'none' ||
                hud.polaroidViewfinderActive ||
                hud.polaroidEquipPhase === 'raising' ||
                hud.polaroidEquipPhase === 'ready' ||
                totalPackedBoxes > 0 ||
                (hud.carriedParcels?.length ?? 0) > 0))) && (
            <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-1">
              {hud.carryingPurchasedOilBarrel && (
                <span className="ps1-hud-text text-base font-bold text-[#ffd98a]">
                  {en ? 'Oil Barrel in cargo' : 'Barril de Óleo na carga'} ({hud.cabinOilCharges}/
                  {hud.maxCabinOilCharges})
                </span>
              )}
              {showBottomHints && hud.hasPolaroidCamera && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onTogglePolaroid();
                  }}
                  className={`ps1-hud-btn cursor-pointer whitespace-nowrap text-base font-bold ${
                    hud.polaroidViewfinderActive || hud.polaroidEquipPhase === 'raising'
                      ? 'text-[#ffe885] underline decoration-2 underline-offset-4'
                      : hud.polaroidFilmRemaining <= 0
                      ? 'text-[#ff8f8f]'
                      : ''
                  } ${isTouch ? 'py-1' : ''}`}
                >
                  {hud.polaroidViewfinderActive || hud.polaroidEquipPhase === 'raising' ? '> ' : ''}
                  {keyTag('[X]')}
                  {en ? 'Camera' : 'Câmera'} ({hud.polaroidFilmRemaining}/{hud.polaroidFilmMax})
                </button>
              )}
              {showBottomHints && hud.hasBestiaryKit && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onToggleBestiary();
                  }}
                  className={`ps1-hud-btn cursor-pointer whitespace-nowrap text-base font-bold ${
                    hud.holdingBestiary
                      ? 'text-[#ffe885] underline decoration-2 underline-offset-4'
                      : ''
                  } ${isTouch ? 'py-1' : ''}`}
                >
                  {hud.holdingBestiary ? '> ' : ''}
                  {keyTag('[Z]')}
                  {en ? 'Bestiary' : 'Bestiário'} ({hud.bestiaryDiscoveredCount}/
                  {hud.bestiaryTotalCount})
                </button>
              )}
              {showBottomHints && hud.polaroidFilmCartridges > 0 && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    if (
                      hud.holdingPolaroidFilm &&
                      hud.hasPolaroidCamera &&
                      hud.polaroidFilmRemaining < hud.polaroidFilmMax
                    ) {
                      onReloadPolaroid();
                    } else {
                      onEquipPolaroidFilm();
                    }
                  }}
                  className={`ps1-hud-btn cursor-pointer whitespace-nowrap text-base font-bold ${
                    hud.holdingPolaroidFilm
                      ? 'text-[#ffe885] underline decoration-2 underline-offset-4'
                      : hud.hasPolaroidCamera && hud.polaroidFilmRemaining <= 0
                      ? 'text-[#9effb5]'
                      : ''
                  } ${isTouch ? 'py-1' : ''}`}
                >
                  {hud.holdingPolaroidFilm ? '> ' : ''}
                  {hud.holdingPolaroidFilm &&
                  hud.hasPolaroidCamera &&
                  hud.polaroidFilmRemaining < hud.polaroidFilmMax
                    ? `${keyTag('[X]')}${en ? 'Insert Film' : 'Inserir Filme'} (${hud.polaroidFilmCartridges})`
                    : `${en ? 'Film' : 'Filme'} (${hud.polaroidFilmCartridges})`}
                </button>
              )}
              {showBottomHints && (totalPackedBoxes > 0 || (hud.carriedParcels?.length ?? 0) > 0) && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onToggleCarryBox();
                  }}
                  className={`ps1-hud-btn cursor-pointer whitespace-nowrap text-base font-bold ${
                    hud.isCarryingBox ? 'underline decoration-2 underline-offset-4' : ''
                  } ${isTouch ? 'py-1' : ''}`}
                >
                  {hud.isCarryingBox ? '> ' : ''}
                  {keyTag('[4]')}
                  {rackParcels.length > 0 && handParcel
                    ? `${en ? 'Swap Box' : 'Trocar Caixa'} (${
                        parcelShortTown ?? (en ? 'Hands' : 'Mãos')
                      } · ${carriedList.length}/${maxContracts})`
                    : `${en ? 'Box' : 'Caixa'} (${parcelShortTown ?? totalPackedBoxes})`}
                </button>
              )}
              {showBottomHints && hud.hasWateringCan && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onToggleWateringCan();
                  }}
                  className={`ps1-hud-btn cursor-pointer whitespace-nowrap text-base font-bold ${
                    hud.holdingWateringCan ? 'underline decoration-2 underline-offset-4' : ''
                  } ${hud.wateringCanWater <= 0 ? 'text-[#ffb86c]' : ''} ${isTouch ? 'py-1' : ''}`}
                >
                  {hud.holdingWateringCan ? '> ' : ''}
                  {keyTag('[5]')}
                  {en ? 'Watering Can' : 'Regador'} ({hud.wateringCanWater}/
                  {hud.maxWateringCanWater})
                </button>
              )}
              {showBottomHints &&
                (hud.leftHandItem !== 'none' ||
                  hud.polaroidViewfinderActive ||
                  hud.polaroidEquipPhase === 'raising' ||
                  hud.polaroidEquipPhase === 'ready') && (
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onUnequipHands();
                    }}
                    className={`ps1-hud-btn cursor-pointer whitespace-nowrap text-base font-bold ${
                      isTouch ? 'py-1' : ''
                    }`}
                  >
                    {keyTag('[6]')}
                    {en ? 'Stow' : 'Guardar'}
                  </button>
                )}
              {showBottomHints && hud.consumables.soundFlasks > 0 && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onUseSoundFlask();
                  }}
                  className={`ps1-hud-btn cursor-pointer whitespace-nowrap text-base font-bold ${
                    isTouch ? 'py-1' : ''
                  }`}
                >
                  {keyTag('[G]')}
                  {en ? 'Sigh' : 'Suspiro'} ({hud.consumables.soundFlasks})
                </button>
              )}
              {showBottomHints && hud.consumables.fairySweets > 0 && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onUseFairySweet();
                  }}
                  className={`ps1-hud-btn cursor-pointer whitespace-nowrap text-base font-bold ${
                    isTouch ? 'py-1' : ''
                  }`}
                >
                  {keyTag('[T]')}
                  {en ? 'Sweets' : 'Doces'} ({hud.consumables.fairySweets})
                </button>
              )}
              {showBottomHints && hud.consumables.sprintTonics > 0 && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onUseSprintTonic();
                  }}
                  className={`ps1-hud-btn cursor-pointer whitespace-nowrap text-base font-bold ${
                    isTouch ? 'py-1' : ''
                  }`}
                >
                  {keyTag('[K]')}
                  {en ? 'Sprint' : 'Corrida'} ({hud.consumables.sprintTonics})
                </button>
              )}
              {showBottomHints && hud.consumables.hotTeas > 0 && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onUseHotTea();
                  }}
                  className={`ps1-hud-btn inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap text-base font-bold ${
                    hud.hasCold
                      ? 'text-[#ffd98a] underline decoration-2 underline-offset-4'
                      : ''
                  } ${isTouch ? 'py-1' : ''}`}
                >
                  <PixelShopItemIcon id="hot_tea" size={16} />
                  <span>
                    {keyTag('[H]')}
                    {en ? 'Tea' : 'Chá'} ({hud.consumables.hotTeas})
                  </span>
                </button>
              )}
              {showBottomHints && hud.consumables.warmElixirs > 0 && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onUseWarmElixir();
                  }}
                  className={`ps1-hud-btn inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap text-base font-bold ${
                    hud.coldImmunityTimer > 0
                      ? 'text-[#ffb86c] underline decoration-2 underline-offset-4'
                      : ''
                  } ${isTouch ? 'py-1' : ''}`}
                >
                  <PixelShopItemIcon id="warm_elixir" size={16} />
                  <span>
                    {keyTag('[J]')}
                    {en ? 'Thermal' : 'Térmico'} ({hud.consumables.warmElixirs})
                  </span>
                </button>
              )}
            </div>
          )}

          {/* Linha 1: Barra de Óleo */}
          <div className="flex items-end justify-end">
            <PixelStatBar
              label={en ? 'Oil' : 'Óleo'}
              percent={oilPct}
              tone="oil"
              widthClass="w-44 sm:w-52"
            />
          </div>

          {/* Linha de base (inferior): [R] Óleo (x/2) logo abaixo da barra de óleo */}
          {showBottomHints && (
            <div className="mt-0.5 flex flex-wrap items-center justify-end gap-x-4 gap-y-1">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onUseOilFlask();
                }}
                className={`ps1-hud-btn cursor-pointer whitespace-nowrap text-base font-bold ${
                  isTouch ? 'py-1' : ''
                }`}
              >
                {keyTag('[R]')}
                {en ? 'Oil' : 'Óleo'} ({hud.oilFlasks}/{hud.maxOilFlasks})
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const GameHud = React.memo(
  GameHudInner,
  (prev, next) => prev.hud === next.hud && prev.onOpenAchievements === next.onOpenAchievements
);
