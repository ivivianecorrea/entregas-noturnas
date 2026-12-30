import React, { useRef, useState } from 'react';
import type { MobileControlId, MobileLayoutMap } from '../game/mobileLayout';
import { MOBILE_CONTROL_BASE_PX } from '../game/mobileLayout';
import type { HudSnapshot } from '../game/types';
import { PixelMushroomCoatIcon } from './PixelMushroomCoatIcon';
import { PixelRaincoatIcon } from './PixelRaincoatIcon';
import { PixelShopItemIcon } from './PixelShopItemIcon';

interface TouchControlsProps {
  hud: HudSnapshot;
  layout: MobileLayoutMap;
  hiddenForEditor?: boolean;
  onMoveChange: (strafe: number, forward: number, sprintActive: boolean) => void;
  onPrimaryAction: () => void;
  onSecondaryAction: () => void;
  onMountDismount: () => void;
  onToggleCamera: () => void;
  onToggleBackpack: () => void;
  onJumpChange: (held: boolean) => void;
  onDescendChange: (held: boolean) => void;
  onToggleCrouch: () => void;
  onToggleLantern: () => void;
  onUseHotTea: () => void;
  onUseWarmElixir: () => void;
  onUnequipRaincoat: () => void;
  onUnequipMushroomCoat: () => void;
  onTogglePolaroid: () => void;
  onShootPolaroid: () => void;
  onReloadPolaroid: () => void;
  onAdjustPolaroidZoom: (deltaSteps: number) => void;
  onToggleBestiary: () => void;
  onBestiaryPrevPage: () => void;
  onBestiaryNextPage: () => void;
  onBestiaryIndex: () => void;
  onBestiaryCloseBook: () => void;
  onToggleRecipeBook: () => void;
  onRecipeBookPrevPage: () => void;
  onRecipeBookNextPage: () => void;
  onRecipeBookIndex: () => void;
  onRecipeBookCloseBook: () => void;
}

const STICK_DEADZONE = 0.12;
const STICK_SPRINT_THRESHOLD = 0.8;

function placedStyle(
  layout: MobileLayoutMap,
  id: MobileControlId,
  extra?: React.CSSProperties
): React.CSSProperties {
  const p = layout[id];
  // Safe-area aware viewport positioning so controls breathe comfortably around notches and home bars.
  const leftExpr = `clamp(calc(env(safe-area-inset-left, 0px) + 42px), ${p.xPct}vw, calc(100vw - env(safe-area-inset-right, 0px) - 42px))`;
  const topExpr = `clamp(calc(env(safe-area-inset-top, 0px) + 46px), ${p.yPct}vh, calc(100vh - env(safe-area-inset-bottom, 0px) - 46px))`;
  return {
    left: leftExpr,
    top: topExpr,
    opacity: p.opacity,
    transform: `translate(-50%, -50%) scale(${p.scale})`,
    transformOrigin: 'center center',
    ...extra,
  };
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  hud,
  layout,
  hiddenForEditor = false,
  onMoveChange,
  onPrimaryAction,
  onSecondaryAction,
  onMountDismount,
  onToggleCamera,
  onToggleBackpack,
  onJumpChange,
  onDescendChange,
  onToggleCrouch,
  onToggleLantern,
  onUseHotTea,
  onUseWarmElixir,
  onUnequipRaincoat,
  onUnequipMushroomCoat,
  onTogglePolaroid,
  onShootPolaroid,
  onReloadPolaroid,
  onAdjustPolaroidZoom,
  onToggleBestiary,
  onBestiaryPrevPage,
  onBestiaryNextPage,
  onBestiaryIndex,
  onBestiaryCloseBook,
  onToggleRecipeBook,
  onRecipeBookPrevPage,
  onRecipeBookNextPage,
  onRecipeBookIndex,
  onRecipeBookCloseBook,
}) => {
  const stickZoneRef = useRef<HTMLDivElement | null>(null);
  const stickPointerIdRef = useRef<number | null>(null);
  const jumpPointerIdRef = useRef<number | null>(null);
  const descendPointerIdRef = useRef<number | null>(null);

  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [stickSprinting, setStickSprinting] = useState(false);

  const modalOpen =
    hud.activeStation !== 'none' ||
    hud.activeDialogue !== null ||
    hud.activeOverlay !== 'none' ||
    hud.backpackOpen ||
    Boolean(hud.mirrorFocusActive);

  if (
    hiddenForEditor ||
    hud.mode !== 'playing' ||
    hud.wakeCutscene.active ||
    hud.activeControlMode !== 'touch' ||
    modalOpen
  ) {
    return null;
  }

  const en = hud.settings.language === 'en';
  const stickBasePx = MOBILE_CONTROL_BASE_PX.joystick.w;
  const stickScale = layout.joystick.scale;
  const stickMaxRadiusCss = 48;

  const updateStickFromClient = (clientX: number, clientY: number) => {
    const el = stickZoneRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    // Divide screen delta by visual scale so knob tracks thumb accurately at any joystick scale.
    const rawDx = (clientX - centerX) / Math.max(0.5, stickScale);
    const rawDy = (clientY - centerY) / Math.max(0.5, stickScale);
    const rawDist = Math.hypot(rawDx, rawDy);
    const clampedDist = Math.min(stickMaxRadiusCss, rawDist);
    const factor = rawDist > 0.001 ? clampedDist / rawDist : 0;
    const kx = rawDx * factor;
    const ky = rawDy * factor;
    setKnobOffset({ x: kx, y: ky });

    const normMag = clampedDist / stickMaxRadiusCss;
    if (normMag < STICK_DEADZONE) {
      setStickSprinting(false);
      onMoveChange(0, 0, false);
      return;
    }

    const strafe = kx / stickMaxRadiusCss;
    const forward = -ky / stickMaxRadiusCss;
    const isSprint = normMag >= STICK_SPRINT_THRESHOLD;
    setStickSprinting(isSprint);
    onMoveChange(strafe, forward, isSprint);
  };

  const resetStick = () => {
    stickPointerIdRef.current = null;
    setKnobOffset({ x: 0, y: 0 });
    setStickSprinting(false);
    onMoveChange(0, 0, false);
  };

  const primaryLabel = hud.isBeingDragged
    ? en
      ? 'FREE!'
      : 'SOLTAR!'
    : en
    ? 'Use'
    : 'Usar';

  const primaryHighlighted = hud.isBeingDragged || Boolean(hud.activePrompt?.available);
  const showSecondaryAction =
    !hud.isMounted &&
    Boolean(
      hud.activePrompt?.hint.includes('[F]') ||
        hud.activePrompt?.hint.includes('[F /') ||
        hud.activePrompt?.hint.includes('AFAGAR') ||
        hud.activePrompt?.hint.includes('PET')
    );
  const hintLower = hud.activePrompt?.hint.toLowerCase() ?? '';
  const secondaryLabel =
    hintLower.includes('afagar') || hintLower.includes('carinho') || hintLower.includes('pet')
      ? en
        ? 'Pet'
        : 'Afagar'
      : hintLower.includes('esvaziar') || hintLower.includes('empty')
      ? en
        ? 'Empty'
        : 'Esvaziar'
      : en
      ? 'Pick Up'
      : 'Pegar';

  const wearingAnyCoat =
    (hud.hasRaincoat && hud.wearingRaincoat) ||
    (hud.hasMushroomCoat && hud.wearingMushroomCoat);
  const promptTargetsMount =
    hud.isMounted ||
    hintLower.includes('montar') ||
    hintLower.includes('desmontar') ||
    hintLower.includes('mount') ||
    hintLower.includes('ride') ||
    hintLower.includes('dismount');

  const handleCoatToggle = () => {
    if (hud.wearingRaincoat) {
      onUnequipRaincoat();
    } else if (hud.wearingMushroomCoat) {
      onUnequipMushroomCoat();
    }
  };

  return (
    <div
      className="pointer-events-none fixed inset-0 z-15 touch-none select-none"
      aria-label={en ? 'Touch controls' : 'Controles táteis'}
    >
      {/* Contextual Top-Right Strip: Polaroid / Book / Lantern / Consumables */}
      <div
        data-touch-control="true"
        className="pointer-events-auto fixed flex max-w-[68vw] flex-wrap items-center justify-end gap-2"
        style={{
          right: 'calc(env(safe-area-inset-right, 0px) + 14px)',
          top: 'calc(env(safe-area-inset-top, 0px) + 64px)',
        }}
      >
        {hud.polaroidViewfinderActive ? (
          <>
            <button
              type="button"
              tabIndex={-1}
              data-touch-control="true"
              disabled={hud.polaroidZoom <= hud.polaroidMinZoom + 0.01}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onAdjustPolaroidZoom(-1);
              }}
              className="font-pixel ps1-hud-text min-h-[44px] touch-none cursor-pointer border-2 border-white/90 bg-black/55 px-3 py-2 text-sm font-bold uppercase text-white shadow-[2px_2px_0px_#000000] active:scale-95 disabled:opacity-45"
            >
              -Zoom
            </button>
            <button
              type="button"
              tabIndex={-1}
              data-touch-control="true"
              disabled={hud.polaroidZoom >= hud.polaroidMaxZoom - 0.01}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onAdjustPolaroidZoom(1);
              }}
              className="font-pixel ps1-hud-text min-h-[44px] touch-none cursor-pointer border-2 border-white/90 bg-black/55 px-3 py-2 text-sm font-bold uppercase text-white shadow-[2px_2px_0px_#000000] active:scale-95 disabled:opacity-45"
            >
              +Zoom
            </button>
            {hud.polaroidFilmRemaining < hud.polaroidFilmMax && hud.polaroidFilmCartridges > 0 && (
              <button
                type="button"
                tabIndex={-1}
                data-touch-control="true"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  onReloadPolaroid();
                }}
                className={`font-pixel ps1-hud-text min-h-[44px] touch-none cursor-pointer border-2 px-3 py-2 text-sm font-bold uppercase shadow-[2px_2px_0px_#000000] active:scale-95 ${
                  hud.polaroidFilmRemaining <= 0
                    ? 'border-[#68e884] bg-[#16361f]/90 text-[#9effb5]'
                    : 'border-white/90 bg-black/55 text-white'
                }`}
              >
                {en ? 'Reload' : 'Recarregar'} ({hud.polaroidFilmCartridges})
              </button>
            )}
            <button
              type="button"
              tabIndex={-1}
              data-touch-control="true"
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onTogglePolaroid();
              }}
              className="font-pixel ps1-hud-text min-h-[44px] touch-none cursor-pointer border-2 border-white/90 bg-black/55 px-3 py-2 text-sm font-bold uppercase text-white shadow-[2px_2px_0px_#000000] active:scale-95"
            >
              {en ? 'Close' : 'Fechar'}
            </button>
            <button
              type="button"
              tabIndex={-1}
              data-touch-control="true"
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onShootPolaroid();
              }}
              className={`font-pixel ps1-hud-text min-h-[48px] touch-none cursor-pointer border-2 px-4 py-2 text-sm font-bold uppercase shadow-[2px_2px_0px_#000000] active:scale-95 ${
                hud.polaroidFilmRemaining <= 0
                  ? 'border-[#ff7a7a] bg-[#451717]/85 text-[#ffb3b3]'
                  : 'border-[#ffe885] bg-[#5c4308]/85 text-[#fff08a]'
              }`}
            >
              {hud.polaroidFilmRemaining <= 0
                ? en
                  ? 'No Film'
                  : 'Sem Filme'
                : en
                ? 'Snap'
                : 'Fotografar'}
            </button>
          </>
        ) : (hud.holdingBestiary && hud.bestiaryBookPhase === 'open') ||
          (hud.holdingRecipeBook && hud.recipeBookPhase === 'open') ? (
          (() => {
            const isRecipe = hud.holdingRecipeBook && hud.recipeBookPhase === 'open';
            const spread = isRecipe ? hud.recipeBookSpread : hud.bestiaryBookSpread;
            const totalSpreads = isRecipe
              ? hud.recipeBookTotalSpreads
              : hud.bestiaryBookTotalSpreads;
            const onPrev = isRecipe ? onRecipeBookPrevPage : onBestiaryPrevPage;
            const onIndex = isRecipe ? onRecipeBookIndex : onBestiaryIndex;
            const onNext = isRecipe ? onRecipeBookNextPage : onBestiaryNextPage;
            const onClose = isRecipe ? onRecipeBookCloseBook : onBestiaryCloseBook;

            return (
              <>
                <button
                  type="button"
                  tabIndex={-1}
                  data-touch-control="true"
                  disabled={spread <= 0}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    onPrev();
                  }}
                  className="font-pixel ps1-hud-text min-h-[44px] touch-none cursor-pointer border-2 border-white/90 bg-black/55 px-3 py-2 text-sm font-bold uppercase text-white shadow-[2px_2px_0px_#000000] active:scale-95 disabled:opacity-40"
                >
                  {en ? '< Page' : '< Pág'}
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  data-touch-control="true"
                  disabled={spread === 0}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    onIndex();
                  }}
                  className="font-pixel ps1-hud-text min-h-[44px] touch-none cursor-pointer border-2 border-white/90 bg-black/55 px-3 py-2 text-sm font-bold uppercase text-white shadow-[2px_2px_0px_#000000] active:scale-95 disabled:opacity-45"
                >
                  {en ? 'Index' : 'Índice'}
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  data-touch-control="true"
                  disabled={spread >= totalSpreads - 1}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    onNext();
                  }}
                  className="font-pixel ps1-hud-text min-h-[44px] touch-none cursor-pointer border-2 border-white/90 bg-black/55 px-3 py-2 text-sm font-bold uppercase text-white shadow-[2px_2px_0px_#000000] active:scale-95 disabled:opacity-40"
                >
                  {en ? 'Page >' : 'Pág >'}
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  data-touch-control="true"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    onClose();
                  }}
                  className="font-pixel ps1-hud-text min-h-[44px] touch-none cursor-pointer border-2 border-[#ffe885] bg-[#4a3210]/80 px-3 py-2 text-sm font-bold uppercase text-[#fff08a] shadow-[2px_2px_0px_#000000] active:scale-95"
                >
                  {en ? 'Close' : 'Fechar'}
                </button>
              </>
            );
          })()
        ) : (
          <>
            <button
              type="button"
              tabIndex={-1}
              data-touch-control="true"
              aria-label={en ? 'Toggle lantern' : 'Alternar lampião'}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onToggleLantern();
              }}
              className={`font-pixel ps1-hud-text min-h-[44px] touch-none cursor-pointer border-2 px-3 py-2 text-xs font-bold uppercase shadow-[2px_2px_0px_#000000] active:scale-95 ${
                hud.lanternMode === 'strong'
                  ? 'border-[#ffe885] bg-[#6e4b08]/85 text-[#fff4a8]'
                  : hud.lanternMode === 'low'
                  ? 'border-[#ffd27a] bg-[#422c0a]/75 text-[#ffe8a6]'
                  : 'border-white/90 bg-black/55 text-white'
              }`}
            >
              {hud.lanternMode === 'strong'
                ? en
                  ? 'Lantern+'
                  : 'Forte'
                : hud.lanternMode === 'low'
                ? en
                  ? 'Lantern'
                  : 'Lampião'
                : en
                ? 'Light'
                : 'Luz'}
            </button>
            {hud.hasRecipeBook && (
              <button
                type="button"
                tabIndex={-1}
                data-touch-control="true"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  onToggleRecipeBook();
                }}
                className={`font-pixel ps1-hud-text min-h-[44px] touch-none cursor-pointer border-2 px-3 py-2 text-xs font-bold uppercase shadow-[2px_2px_0px_#000000] active:scale-95 ${
                  hud.holdingRecipeBook
                    ? 'border-[#95c97a] bg-[#1f3a24]/85 text-[#d7f5b5]'
                    : 'border-white/90 bg-black/55 text-white'
                }`}
              >
                {en ? 'Recipes' : 'Receitas'}
              </button>
            )}
            {hud.hasPolaroidCamera && (
              <>
                <button
                  type="button"
                  tabIndex={-1}
                  data-touch-control="true"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    onTogglePolaroid();
                  }}
                  className={`font-pixel ps1-hud-text min-h-[44px] touch-none cursor-pointer border-2 px-3 py-2 text-xs font-bold uppercase shadow-[2px_2px_0px_#000000] active:scale-95 ${
                    hud.polaroidFilmRemaining <= 0
                      ? 'border-[#ff7a7a] bg-[#361414]/75 text-[#ffb3b3]'
                      : 'border-white/90 bg-black/55 text-white'
                  }`}
                >
                  {en ? 'Polaroid' : 'Foto'} ({hud.polaroidFilmRemaining})
                </button>
                {hud.polaroidFilmCartridges > 0 && hud.polaroidFilmRemaining < hud.polaroidFilmMax && (
                  <button
                    type="button"
                    tabIndex={-1}
                    data-touch-control="true"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      onReloadPolaroid();
                    }}
                    className="font-pixel ps1-hud-text min-h-[44px] touch-none cursor-pointer border-2 border-[#68e884] bg-[#16361f]/85 px-3 py-2 text-xs font-bold uppercase text-[#9effb5] shadow-[2px_2px_0px_#000000] active:scale-95"
                  >
                    {en ? 'Film' : 'Filme'} ({hud.polaroidFilmCartridges})
                  </button>
                )}
              </>
            )}
            {hud.hasBestiaryKit && (
              <button
                type="button"
                tabIndex={-1}
                data-touch-control="true"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  onToggleBestiary();
                }}
                className={`font-pixel ps1-hud-text min-h-[44px] touch-none cursor-pointer border-2 px-3 py-2 text-xs font-bold uppercase shadow-[2px_2px_0px_#000000] active:scale-95 ${
                  hud.holdingBestiary
                    ? 'border-[#ffe047] bg-[#5c4308]/75 text-[#fff08a]'
                    : 'border-white/90 bg-black/55 text-white'
                }`}
              >
                {en ? 'Bestiary' : 'Bestiário'}
              </button>
            )}
            {hud.consumables.hotTeas > 0 && (
              <button
                type="button"
                tabIndex={-1}
                data-touch-control="true"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  onUseHotTea();
                }}
                className={`font-pixel ps1-hud-text inline-flex min-h-[44px] touch-none cursor-pointer items-center gap-1.5 border-2 px-3 py-2 text-xs font-bold uppercase shadow-[2px_2px_0px_#000000] active:scale-95 ${
                  hud.hasCold
                    ? 'border-[#ffc95c] bg-[#5c3008]/80 text-[#ffe8a6]'
                    : 'border-white/90 bg-black/55 text-white'
                }`}
              >
                <PixelShopItemIcon id="hot_tea" size={16} />
                <span>({hud.consumables.hotTeas})</span>
              </button>
            )}
            {hud.consumables.warmElixirs > 0 && (
              <button
                type="button"
                tabIndex={-1}
                data-touch-control="true"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  onUseWarmElixir();
                }}
                className={`font-pixel ps1-hud-text inline-flex min-h-[44px] touch-none cursor-pointer items-center gap-1.5 border-2 px-3 py-2 text-xs font-bold uppercase shadow-[2px_2px_0px_#000000] active:scale-95 ${
                  hud.coldImmunityTimer > 0
                    ? 'border-[#ffb86c] bg-[#5c2608]/80 text-[#ffe0bd]'
                    : 'border-white/90 bg-black/55 text-white'
                }`}
              >
                <PixelShopItemIcon id="warm_elixir" size={16} />
                <span>({hud.consumables.warmElixirs})</span>
              </button>
            )}
            {showSecondaryAction && (
              <button
                type="button"
                tabIndex={-1}
                data-touch-control="true"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  onSecondaryAction();
                }}
                className="font-pixel ps1-hud-text min-h-[48px] min-w-[78px] touch-none cursor-pointer border-2 border-[#ffe885] bg-[#4a3210]/85 px-3 py-2 text-xs font-bold uppercase text-[#fff08a] shadow-[2px_2px_0px_#000000] active:scale-95"
              >
                {secondaryLabel}
              </button>
            )}
          </>
        )}
      </div>

      {/* Customizable 1: Large Virtual Movement / Flight Joystick */}
      <div
        data-touch-control="true"
        className="pointer-events-auto fixed flex flex-col items-center gap-1"
        style={placedStyle(layout, 'joystick')}
      >
        <div
          ref={stickZoneRef}
          role="slider"
          data-touch-control="true"
          aria-label={
            hud.isMounted
              ? en
                ? 'Flight stick'
                : 'Analógico de voo'
              : en
              ? 'Movement stick'
              : 'Analógico de movimento'
          }
          aria-valuetext={`${Math.round(knobOffset.x)},${Math.round(-knobOffset.y)}`}
          style={{ width: stickBasePx, height: stickBasePx }}
          onPointerDown={(e) => {
            e.stopPropagation();
            e.preventDefault();
            if (stickPointerIdRef.current !== null) return;
            stickPointerIdRef.current = e.pointerId;
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // ignore
            }
            updateStickFromClient(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (stickPointerIdRef.current !== e.pointerId) return;
            e.stopPropagation();
            e.preventDefault();
            updateStickFromClient(e.clientX, e.clientY);
          }}
          onPointerUp={(e) => {
            if (stickPointerIdRef.current !== e.pointerId) return;
            e.stopPropagation();
            resetStick();
          }}
          onPointerCancel={(e) => {
            if (stickPointerIdRef.current !== e.pointerId) return;
            e.stopPropagation();
            resetStick();
          }}
          onLostPointerCapture={() => {
            if (stickPointerIdRef.current !== null) {
              resetStick();
            }
          }}
          className="relative flex touch-none items-center justify-center rounded-full border-2 border-white/85 bg-black/45 shadow-[2px_2px_0px_#000000]"
        >
          <span className="pointer-events-none absolute top-2 h-2 w-0.5 bg-white/50" />
          <span className="pointer-events-none absolute bottom-2 h-2 w-0.5 bg-white/50" />
          <span className="pointer-events-none absolute left-2 h-0.5 w-2 bg-white/50" />
          <span className="pointer-events-none absolute right-2 h-0.5 w-2 bg-white/50" />

          <div
            style={{
              transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
            }}
            className={`pointer-events-none flex h-14 w-14 items-center justify-center rounded-full border-2 shadow-[2px_2px_0px_#000000] transition-colors ${
              stickSprinting
                ? 'border-[#ffe885] bg-white/55'
                : 'border-white bg-white/30'
            }`}
          />
        </div>
        <span className="font-pixel ps1-hud-text text-[11px] font-bold uppercase tracking-wider">
          {hud.isMounted
            ? en
              ? 'Fly'
              : 'Voar'
            : stickSprinting
            ? en
              ? 'Sprint'
              : 'Correr'
            : en
            ? 'Move'
            : 'Mover'}
        </span>
      </div>

      {/* Customizable 2: Interact (Primary) */}
      <button
        type="button"
        tabIndex={-1}
        data-touch-control="true"
        aria-label={primaryLabel}
        style={placedStyle(layout, 'interact', {
          width: MOBILE_CONTROL_BASE_PX.interact.w,
          height: MOBILE_CONTROL_BASE_PX.interact.h,
        })}
        onPointerDown={(e) => {
          e.stopPropagation();
          e.preventDefault();
          onPrimaryAction();
        }}
        className={`pointer-events-auto fixed font-pixel ps1-hud-text flex touch-none cursor-pointer items-center justify-center rounded-full border-2 text-xs font-bold uppercase text-white shadow-[2px_2px_0px_#000000] active:scale-95 ${
          hud.isBeingDragged
            ? 'animate-pulse border-[#ffe885] bg-[#6e4b08]/85'
            : primaryHighlighted
            ? 'border-[#ffe885] bg-white/30'
            : 'border-white/85 bg-black/50'
        }`}
      >
        {primaryLabel}
      </button>

      {/* Customizable 3: Jump / Ascend */}
      <button
        type="button"
        tabIndex={-1}
        data-touch-control="true"
        aria-label={hud.isMounted ? (en ? 'Ascend' : 'Subir') : en ? 'Jump' : 'Pular'}
        style={placedStyle(layout, 'jump', {
          width: MOBILE_CONTROL_BASE_PX.jump.w,
          height: MOBILE_CONTROL_BASE_PX.jump.h,
        })}
        onPointerDown={(e) => {
          e.stopPropagation();
          e.preventDefault();
          jumpPointerIdRef.current = e.pointerId;
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // ignore
          }
          onJumpChange(true);
        }}
        onPointerUp={(e) => {
          if (jumpPointerIdRef.current !== e.pointerId) return;
          e.stopPropagation();
          jumpPointerIdRef.current = null;
          onJumpChange(false);
        }}
        onPointerCancel={(e) => {
          if (jumpPointerIdRef.current !== e.pointerId) return;
          e.stopPropagation();
          jumpPointerIdRef.current = null;
          onJumpChange(false);
        }}
        onLostPointerCapture={() => {
          jumpPointerIdRef.current = null;
          onJumpChange(false);
        }}
        className="pointer-events-auto fixed font-pixel ps1-hud-text flex touch-none cursor-pointer items-center justify-center rounded-full border-2 border-white/85 bg-black/50 text-xs font-bold uppercase text-white shadow-[2px_2px_0px_#000000] active:bg-white/25"
      >
        {hud.isMounted ? (en ? 'Up' : 'Subir') : en ? 'Jump' : 'Pular'}
      </button>

      {/* Customizable 4: Descend / Crouch */}
      {(hud.isMounted || hud.waterZone !== 'deep') && (
        <button
          type="button"
          tabIndex={-1}
          data-touch-control="true"
          aria-pressed={!hud.isMounted ? hud.isCrouching : undefined}
          style={placedStyle(layout, 'descend', {
            minWidth: MOBILE_CONTROL_BASE_PX.descend.w,
            minHeight: MOBILE_CONTROL_BASE_PX.descend.h,
          })}
          onPointerDown={(e) => {
            e.stopPropagation();
            e.preventDefault();
            if (hud.isMounted) {
              descendPointerIdRef.current = e.pointerId;
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // ignore
              }
              onDescendChange(true);
            } else {
              onToggleCrouch();
            }
          }}
          onPointerUp={(e) => {
            if (!hud.isMounted || descendPointerIdRef.current !== e.pointerId) return;
            e.stopPropagation();
            descendPointerIdRef.current = null;
            onDescendChange(false);
          }}
          onPointerCancel={(e) => {
            if (!hud.isMounted || descendPointerIdRef.current !== e.pointerId) return;
            e.stopPropagation();
            descendPointerIdRef.current = null;
            onDescendChange(false);
          }}
          onLostPointerCapture={() => {
            if (hud.isMounted) {
              descendPointerIdRef.current = null;
              onDescendChange(false);
            }
          }}
          className={`pointer-events-auto fixed font-pixel ps1-hud-text flex touch-none cursor-pointer items-center justify-center border-2 px-2.5 text-[11px] font-bold uppercase shadow-[2px_2px_0px_#000000] active:scale-95 ${
            !hud.isMounted && hud.isCrouching
              ? 'border-[#d7f5b5] bg-[#2a4a16]/85 text-[#e6ffca]'
              : 'border-white/85 bg-black/50 text-white'
          }`}
        >
          {hud.isMounted
            ? en
              ? 'Down'
              : 'Descer'
            : en
            ? hud.isCrouching
              ? 'Low'
              : 'Crouch'
            : hud.isCrouching
            ? 'Baixo'
            : 'Agachar'}
        </button>
      )}

      {/* Customizable 5: Mount / Dismount */}
      {promptTargetsMount && (
        <button
          type="button"
          tabIndex={-1}
          data-touch-control="true"
          style={placedStyle(layout, 'mount', {
            minWidth: MOBILE_CONTROL_BASE_PX.mount.w,
            minHeight: MOBILE_CONTROL_BASE_PX.mount.h,
          })}
          onPointerDown={(e) => {
            e.stopPropagation();
            e.preventDefault();
            onMountDismount();
          }}
          className={`pointer-events-auto fixed font-pixel ps1-hud-text flex touch-none cursor-pointer items-center justify-center border-2 px-2.5 text-[11px] font-bold uppercase shadow-[2px_2px_0px_#000000] active:scale-95 ${
            hud.isMounted
              ? 'border-[#ffe885] bg-[#5c4308]/85 text-[#fff08a]'
              : 'border-[#95c97a] bg-[#1f3a24]/85 text-[#d7f5b5]'
          }`}
        >
          {hud.isMounted ? (en ? 'Exit' : 'Descer') : en ? 'Mount' : 'Montar'}
        </button>
      )}

      {/* Customizable 6: Remove / Use Coat */}
      {wearingAnyCoat && (
        <button
          type="button"
          tabIndex={-1}
          data-touch-control="true"
          aria-label={en ? 'Remove coat' : 'Tirar roupa'}
          style={placedStyle(layout, 'coat', {
            minWidth: MOBILE_CONTROL_BASE_PX.coat.w,
            minHeight: MOBILE_CONTROL_BASE_PX.coat.h,
          })}
          onPointerDown={(e) => {
            e.stopPropagation();
            e.preventDefault();
            handleCoatToggle();
          }}
          className={`pointer-events-auto fixed font-pixel ps1-hud-text flex touch-none cursor-pointer items-center justify-center gap-1 border-2 px-2.5 text-[11px] font-bold uppercase shadow-[2px_2px_0px_#000000] active:scale-95 ${
            hud.wearingRaincoat
              ? 'border-[#ffe047] bg-[#5c4308]/80 text-[#fff08a]'
              : 'border-[#d16244] bg-[#4f2217]/85 text-[#f6d0a4]'
          }`}
        >
          {hud.wearingRaincoat ? (
            <PixelRaincoatIcon size={16} worn />
          ) : (
            <PixelMushroomCoatIcon size={16} worn />
          )}
          <span>{en ? 'Coat' : 'Roupa'}</span>
        </button>
      )}

      {/* Customizable 7: Toggle Camera Perspective (1st / 3rd person) */}
      <button
        type="button"
        tabIndex={-1}
        data-touch-control="true"
        aria-label={en ? 'Toggle camera perspective' : 'Alternar câmera'}
        style={placedStyle(layout, 'camera', {
          minWidth: MOBILE_CONTROL_BASE_PX.camera.w,
          minHeight: MOBILE_CONTROL_BASE_PX.camera.h,
        })}
        onPointerDown={(e) => {
          e.stopPropagation();
          e.preventDefault();
          onToggleCamera();
        }}
        className="pointer-events-auto fixed font-pixel ps1-hud-text flex touch-none cursor-pointer items-center justify-center border-2 border-white/85 bg-black/50 px-2.5 text-[11px] font-bold uppercase text-white shadow-[2px_2px_0px_#000000] active:scale-95"
      >
        {en ? 'Cam' : 'Câm.'}
      </button>

      {/* Customizable 8: Open Backpack */}
      <button
        type="button"
        tabIndex={-1}
        data-touch-control="true"
        aria-label={en ? 'Open backpack' : 'Abrir mochila'}
        style={placedStyle(layout, 'backpack', {
          minWidth: MOBILE_CONTROL_BASE_PX.backpack.w,
          minHeight: MOBILE_CONTROL_BASE_PX.backpack.h,
        })}
        onPointerDown={(e) => {
          e.stopPropagation();
          e.preventDefault();
          onToggleBackpack();
        }}
        className="pointer-events-auto fixed font-pixel ps1-hud-text flex touch-none cursor-pointer items-center justify-center border-2 border-white/85 bg-black/50 px-2.5 text-[11px] font-bold uppercase text-white shadow-[2px_2px_0px_#000000] active:scale-95"
      >
        {en ? 'Bag' : 'Mochila'}
      </button>
    </div>
  );
};
