import React, { useRef, useState } from 'react';
import type { HudSnapshot } from '../game/types';
import { PixelMushroomCoatIcon } from './PixelMushroomCoatIcon';
import { PixelRaincoatIcon } from './PixelRaincoatIcon';
import { PixelShopItemIcon } from './PixelShopItemIcon';

interface TouchControlsProps {
  hud: HudSnapshot;
  onMoveChange: (strafe: number, forward: number, sprintActive: boolean) => void;
  onPrimaryAction: () => void;
  onSecondaryAction: () => void;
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

const STICK_MAX_RADIUS = 38;
const STICK_DEADZONE = 0.14;
const STICK_SPRINT_THRESHOLD = 0.82;

export const TouchControls: React.FC<TouchControlsProps> = ({
  hud,
  onMoveChange,
  onPrimaryAction,
  onSecondaryAction,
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
    hud.mode !== 'playing' ||
    hud.wakeCutscene.active ||
    hud.activeControlMode !== 'touch' ||
    modalOpen
  ) {
    return null;
  }

  const en = hud.settings.language === 'en';

  const updateStickFromClient = (clientX: number, clientY: number) => {
    const el = stickZoneRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const rawDx = clientX - centerX;
    const rawDy = clientY - centerY;
    const rawDist = Math.hypot(rawDx, rawDy);
    const clampedDist = Math.min(STICK_MAX_RADIUS, rawDist);
    const scale = rawDist > 0.001 ? clampedDist / rawDist : 0;
    const kx = rawDx * scale;
    const ky = rawDy * scale;
    setKnobOffset({ x: kx, y: ky });

    const normMag = clampedDist / STICK_MAX_RADIUS;
    if (normMag < STICK_DEADZONE) {
      setStickSprinting(false);
      onMoveChange(0, 0, false);
      return;
    }

    const strafe = kx / STICK_MAX_RADIUS;
    const forward = -ky / STICK_MAX_RADIUS;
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
      ? 'BREAK FREE!'
      : 'SOLTAR!'
    : hud.isMounted
    ? en
      ? 'Dismount'
      : 'Desmontar'
    : en
    ? 'Interact'
    : 'Interagir';

  const primaryHighlighted = hud.isBeingDragged || Boolean(hud.activePrompt?.available);
  const showSecondaryAction =
    !hud.isMounted &&
    Boolean(
      hud.activePrompt?.hint.includes('[F]') ||
        hud.activePrompt?.hint.includes('[F /')
    );
  const hintLower = hud.activePrompt?.hint.toLowerCase() ?? '';
  const secondaryLabel =
    hintLower.includes('carinho') || hintLower.includes('pet')
      ? en
        ? 'Pet'
        : 'Carinho'
      : hintLower.includes('esvaziar') || hintLower.includes('empty')
      ? en
        ? 'Empty'
        : 'Esvaziar'
      : en
      ? 'Pick Up'
      : 'Pegar';

  return (
    <div
      className="pointer-events-none fixed inset-0 z-15 touch-none select-none"
      aria-label={en ? 'Touch controls' : 'Controles táteis'}
    >
      {/* Left Thumb: Virtual Movement / Flight Joystick */}
      <div className="pointer-events-auto fixed bottom-36 left-4 flex flex-col items-center gap-1.5 sm:bottom-40 sm:left-6">
        <div
          ref={stickZoneRef}
          role="slider"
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
          className="relative flex h-28 w-28 touch-none items-center justify-center rounded-full border-2 border-white/80 bg-black/40 shadow-[2px_2px_0px_#000000]"
        >
          {/* Subtle directional ticks */}
          <span className="pointer-events-none absolute top-1.5 h-1.5 w-0.5 bg-white/45" />
          <span className="pointer-events-none absolute bottom-1.5 h-1.5 w-0.5 bg-white/45" />
          <span className="pointer-events-none absolute left-1.5 h-0.5 w-1.5 bg-white/45" />
          <span className="pointer-events-none absolute right-1.5 h-0.5 w-1.5 bg-white/45" />

          {/* Draggable inner thumb */}
          <div
            style={{
              transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
            }}
            className={`pointer-events-none flex h-11 w-11 items-center justify-center rounded-full border-2 shadow-[2px_2px_0px_#000000] transition-colors ${
              stickSprinting
                ? 'border-white bg-white/45'
                : 'border-white bg-white/25'
            }`}
          />
        </div>
        <span className="font-pixel ps1-hud-text text-xs font-bold uppercase tracking-wider">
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

      {/* Right Thumb: Contextual Action + Polaroid / Bestiary / Raincoat + Jump / Ascend / Descend */}
      <div className="pointer-events-auto fixed bottom-36 right-4 flex flex-col items-end gap-2.5 sm:bottom-40 sm:right-6">
        {hud.polaroidViewfinderActive ? (
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              tabIndex={-1}
              disabled={hud.polaroidZoom <= hud.polaroidMinZoom + 0.01}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onAdjustPolaroidZoom(-1);
              }}
              className="font-pixel ps1-hud-text min-h-[42px] touch-none cursor-pointer border-2 border-white/90 bg-black/55 px-3 py-2 text-sm font-bold uppercase text-white shadow-[2px_2px_0px_#000000] active:scale-95 disabled:opacity-45"
            >
              -Zoom
            </button>
            <button
              type="button"
              tabIndex={-1}
              disabled={hud.polaroidZoom >= hud.polaroidMaxZoom - 0.01}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onAdjustPolaroidZoom(1);
              }}
              className="font-pixel ps1-hud-text min-h-[42px] touch-none cursor-pointer border-2 border-white/90 bg-black/55 px-3 py-2 text-sm font-bold uppercase text-white shadow-[2px_2px_0px_#000000] active:scale-95 disabled:opacity-45"
            >
              +Zoom
            </button>
            {hud.polaroidFilmRemaining < hud.polaroidFilmMax && hud.polaroidFilmCartridges > 0 && (
              <button
                type="button"
                tabIndex={-1}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  onReloadPolaroid();
                }}
                className={`font-pixel ps1-hud-text min-h-[42px] touch-none cursor-pointer border-2 px-3 py-2 text-sm font-bold uppercase shadow-[2px_2px_0px_#000000] active:scale-95 ${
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
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onTogglePolaroid();
              }}
              className="font-pixel ps1-hud-text min-h-[42px] touch-none cursor-pointer border-2 border-white/90 bg-black/55 px-3 py-2 text-sm font-bold uppercase text-white shadow-[2px_2px_0px_#000000] active:scale-95"
            >
              {en ? 'Close' : 'Fechar'}
            </button>
            <button
              type="button"
              tabIndex={-1}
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
          </div>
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
              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  tabIndex={-1}
                  disabled={spread <= 0}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    onPrev();
                  }}
                  className="font-pixel ps1-hud-text min-h-[42px] touch-none cursor-pointer border-2 border-white/90 bg-black/55 px-3 py-2 text-sm font-bold uppercase text-white shadow-[2px_2px_0px_#000000] active:scale-95 disabled:opacity-40"
                >
                  {en ? '< Page' : '< Pág'}
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  disabled={spread === 0}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    onIndex();
                  }}
                  className="font-pixel ps1-hud-text min-h-[42px] touch-none cursor-pointer border-2 border-white/90 bg-black/55 px-3 py-2 text-sm font-bold uppercase text-white shadow-[2px_2px_0px_#000000] active:scale-95 disabled:opacity-45"
                >
                  {en ? 'Index' : 'Índice'}
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  disabled={spread >= totalSpreads - 1}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    onNext();
                  }}
                  className="font-pixel ps1-hud-text min-h-[42px] touch-none cursor-pointer border-2 border-white/90 bg-black/55 px-3 py-2 text-sm font-bold uppercase text-white shadow-[2px_2px_0px_#000000] active:scale-95 disabled:opacity-40"
                >
                  {en ? 'Page >' : 'Pág >'}
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    onClose();
                  }}
                  className="font-pixel ps1-hud-text min-h-[42px] touch-none cursor-pointer border-2 border-[#ffe885] bg-[#4a3210]/80 px-3 py-2 text-sm font-bold uppercase text-[#fff08a] shadow-[2px_2px_0px_#000000] active:scale-95"
                >
                  {en ? 'Close' : 'Fechar'}
                </button>
              </div>
            );
          })()
        ) : (
        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            tabIndex={-1}
            aria-label={en ? 'Toggle lantern' : 'Alternar lampião'}
            onPointerDown={(e) => {
              e.stopPropagation();
              e.preventDefault();
              onToggleLantern();
            }}
            className={`font-pixel ps1-hud-text min-h-[42px] touch-none cursor-pointer border-2 px-3 py-2 text-sm font-bold uppercase shadow-[2px_2px_0px_#000000] active:scale-95 ${
              hud.lanternMode === 'strong'
                ? 'border-[#ffe885] bg-[#6e4b08]/85 text-[#fff4a8]'
                : hud.lanternMode === 'low'
                ? 'border-[#ffd27a] bg-[#422c0a]/75 text-[#ffe8a6]'
                : 'border-white/90 bg-black/50 text-white'
            }`}
          >
            {hud.lanternMode === 'strong'
              ? en
                ? 'Lantern · High'
                : 'Lampião · Forte'
              : hud.lanternMode === 'low'
              ? en
                ? 'Lantern · Low'
                : 'Lampião · Fraca'
              : en
              ? 'Lantern'
              : 'Lampião'}
          </button>
          {hud.hasRecipeBook && (
            <button
              type="button"
              tabIndex={-1}
              aria-label={en ? 'Recipes' : 'Receitas'}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onToggleRecipeBook();
              }}
              className={`font-pixel ps1-hud-text min-h-[42px] touch-none cursor-pointer border-2 px-3 py-2 text-sm font-bold uppercase shadow-[2px_2px_0px_#000000] active:scale-95 ${
                hud.holdingRecipeBook
                  ? 'border-[#95c97a] bg-[#1f3a24]/85 text-[#d7f5b5]'
                  : 'border-white/90 bg-black/50 text-white'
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
                aria-label={en ? 'Open Polaroid camera' : 'Abrir câmera Polaroid'}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  onTogglePolaroid();
                }}
                className={`font-pixel ps1-hud-text min-h-[42px] touch-none cursor-pointer border-2 px-3 py-2 text-sm font-bold uppercase shadow-[2px_2px_0px_#000000] active:scale-95 ${
                  hud.polaroidFilmRemaining <= 0
                    ? 'border-[#ff7a7a] bg-[#361414]/75 text-[#ffb3b3]'
                    : 'border-white/90 bg-black/50 text-white'
                }`}
              >
                {en ? 'Camera' : 'Câmera'} ({hud.polaroidFilmRemaining}/{hud.polaroidFilmMax})
              </button>
              {hud.polaroidFilmCartridges > 0 && hud.polaroidFilmRemaining < hud.polaroidFilmMax && (
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label={en ? 'Reload Polaroid film' : 'Recarregar filme Polaroid'}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    onReloadPolaroid();
                  }}
                  className="font-pixel ps1-hud-text min-h-[42px] touch-none cursor-pointer border-2 border-[#68e884] bg-[#16361f]/85 px-3 py-2 text-sm font-bold uppercase text-[#9effb5] shadow-[2px_2px_0px_#000000] active:scale-95"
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
              aria-label={en ? 'Bestiary' : 'Bestiário'}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onToggleBestiary();
              }}
              className={`font-pixel ps1-hud-text min-h-[42px] touch-none cursor-pointer border-2 px-3 py-2 text-sm font-bold uppercase shadow-[2px_2px_0px_#000000] active:scale-95 ${
                hud.holdingBestiary
                  ? 'border-[#ffe047] bg-[#5c4308]/75 text-[#fff08a]'
                  : 'border-white/90 bg-black/50 text-white'
              }`}
            >
              {en ? 'Bestiary' : 'Bestiário'}
            </button>
          )}
          {hud.consumables.hotTeas > 0 && (
            <button
              type="button"
              tabIndex={-1}
              aria-label={en ? 'Drink Hot Tea' : 'Tomar Chá Quente'}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onUseHotTea();
              }}
              className={`font-pixel ps1-hud-text inline-flex min-h-[42px] touch-none cursor-pointer items-center gap-1.5 border-2 px-3 py-2 text-sm font-bold uppercase shadow-[2px_2px_0px_#000000] active:scale-95 ${
                hud.hasCold
                  ? 'border-[#ffc95c] bg-[#5c3008]/80 text-[#ffe8a6]'
                  : 'border-white/90 bg-black/50 text-white'
              }`}
            >
              <PixelShopItemIcon id="hot_tea" size={18} />
              <span>
                {en ? 'Tea' : 'Chá'} ({hud.consumables.hotTeas})
              </span>
            </button>
          )}
          {hud.consumables.warmElixirs > 0 && (
            <button
              type="button"
              tabIndex={-1}
              aria-label={en ? 'Drink Thermal Elixir' : 'Beber Elixir Térmico'}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onUseWarmElixir();
              }}
              className={`font-pixel ps1-hud-text inline-flex min-h-[42px] touch-none cursor-pointer items-center gap-1.5 border-2 px-3 py-2 text-sm font-bold uppercase shadow-[2px_2px_0px_#000000] active:scale-95 ${
                hud.coldImmunityTimer > 0
                  ? 'border-[#ffb86c] bg-[#5c2608]/80 text-[#ffe0bd]'
                  : 'border-white/90 bg-black/50 text-white'
              }`}
            >
              <PixelShopItemIcon id="warm_elixir" size={18} />
              <span>
                {en ? 'Thermal' : 'Térmico'} ({hud.consumables.warmElixirs})
              </span>
            </button>
          )}
          {hud.hasRaincoat && hud.wearingRaincoat && (
            <button
              type="button"
              tabIndex={-1}
              aria-label={en ? 'Remove raincoat' : 'Tirar capa de chuva'}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onUnequipRaincoat();
              }}
              className="font-pixel ps1-hud-text inline-flex min-h-[42px] touch-none cursor-pointer items-center gap-1.5 border-2 border-[#ffe047] bg-[#5c4308]/75 px-3 py-2 text-sm font-bold uppercase text-[#fff08a] shadow-[2px_2px_0px_#000000] active:scale-95"
            >
              <PixelRaincoatIcon size={18} worn />
              <span>{en ? 'Remove Coat' : 'Tirar Capa'}</span>
            </button>
          )}
          {hud.hasMushroomCoat && hud.wearingMushroomCoat && !hud.wearingRaincoat && (
            <button
              type="button"
              tabIndex={-1}
              aria-label={en ? 'Remove mushroom coat' : 'Tirar casaco de cogumelos'}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onUnequipMushroomCoat();
              }}
              className="font-pixel ps1-hud-text inline-flex min-h-[42px] touch-none cursor-pointer items-center gap-1.5 border-2 border-[#d16244] bg-[#4f2217]/80 px-3 py-2 text-sm font-bold uppercase text-[#f6d0a4] shadow-[2px_2px_0px_#000000] active:scale-95"
            >
              <PixelMushroomCoatIcon size={18} worn />
              <span>{en ? 'Remove Coat' : 'Tirar Casaco'}</span>
            </button>
          )}
          {showSecondaryAction && (
            <button
              type="button"
              tabIndex={-1}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onSecondaryAction();
              }}
              className="font-pixel ps1-hud-text min-h-[42px] min-w-[96px] touch-none cursor-pointer border-2 border-white/90 bg-black/50 px-3 py-2 text-sm font-bold uppercase text-white shadow-[2px_2px_0px_#000000] active:scale-95"
            >
              {secondaryLabel}
            </button>
          )}
        </div>
        )}

        <div className="flex items-end gap-2.5">
          {hud.isMounted ? (
            <button
              type="button"
              tabIndex={-1}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                descendPointerIdRef.current = e.pointerId;
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  // ignore
                }
                onDescendChange(true);
              }}
              onPointerUp={(e) => {
                if (descendPointerIdRef.current !== e.pointerId) return;
                e.stopPropagation();
                descendPointerIdRef.current = null;
                onDescendChange(false);
              }}
              onPointerCancel={(e) => {
                if (descendPointerIdRef.current !== e.pointerId) return;
                e.stopPropagation();
                descendPointerIdRef.current = null;
                onDescendChange(false);
              }}
              onLostPointerCapture={() => {
                descendPointerIdRef.current = null;
                onDescendChange(false);
              }}
              className="font-pixel ps1-hud-text min-h-[50px] min-w-[82px] touch-none cursor-pointer border-2 border-white/85 bg-black/45 px-3 py-2 text-sm font-bold uppercase text-white shadow-[2px_2px_0px_#000000] active:bg-white/25"
            >
              {en ? 'Descend' : 'Descer'}
            </button>
          ) : hud.waterZone !== 'deep' ? (
            <button
              type="button"
              tabIndex={-1}
              aria-pressed={hud.isCrouching}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onToggleCrouch();
              }}
              className={`font-pixel ps1-hud-text min-h-[50px] min-w-[82px] touch-none cursor-pointer border-2 px-3 py-2 text-sm font-bold uppercase shadow-[2px_2px_0px_#000000] active:scale-95 ${
                hud.isCrouching
                  ? 'border-[#d7f5b5] bg-[#2a4a16]/85 text-[#e6ffca]'
                  : 'border-white/85 bg-black/45 text-white'
              }`}
            >
              {en ? (hud.isCrouching ? 'Crouched' : 'Crouch') : hud.isCrouching ? 'Agachado' : 'Agachar'}
            </button>
          ) : null}

          <button
            type="button"
            tabIndex={-1}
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
            className="font-pixel ps1-hud-text min-h-[50px] min-w-[82px] touch-none cursor-pointer border-2 border-white/85 bg-black/45 px-3 py-2 text-sm font-bold uppercase text-white shadow-[2px_2px_0px_#000000] active:bg-white/25"
          >
            {hud.isMounted ? (en ? 'Ascend' : 'Subir') : en ? 'Jump' : 'Pular'}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onPointerDown={(e) => {
              e.stopPropagation();
              e.preventDefault();
              onPrimaryAction();
            }}
            className={`font-pixel ps1-hud-text min-h-[56px] min-w-[104px] touch-none cursor-pointer border-2 px-3.5 py-2.5 text-sm font-bold uppercase text-white shadow-[2px_2px_0px_#000000] active:scale-95 ${
              hud.isBeingDragged
                ? 'animate-pulse border-white bg-white/35'
                : primaryHighlighted
                ? 'border-white bg-white/25'
                : 'border-white/80 bg-black/45'
            }`}
          >
            {primaryLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
