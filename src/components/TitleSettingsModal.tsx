import React, { useEffect, useRef, useState } from 'react';
import { LANGUAGE_OPTIONS, type GameLanguage } from '../game/i18n';
import { INPUT_MODE_LABELS, INPUT_MODE_ORDER } from '../game/inputMode';
import type { KeybindMap } from '../game/keybinds';
import { getGraphicsQualityLabel, GRAPHICS_QUALITY_ORDER } from '../game/ps1Config';
import type { ActiveControlMode, GraphicsQualityMode, InputModePreference } from '../game/types';
import {
  KeybindsPanel,
  MobileControlsSettingsPanel,
  SettingsTabBar,
  type SettingsSubTab,
  UiScalePanel,
} from './ControlSettingsPanels';
import { PixelTrophyIcon } from './PixelBadgeIcon';
import { PixelGearIcon } from './PixelGearIcon';
import { PixelSpeakerIcon } from './SoundSettingsModal';

interface TitleSettingsModalProps {
  open: boolean;
  disabledEscape?: boolean;
  language: GameLanguage;
  inputModePreference: InputModePreference;
  activeControlMode: ActiveControlMode;
  bottomHudHintsEnabled: boolean;
  graphicsQuality: GraphicsQualityMode;
  muted: boolean;
  masterVolume: number;
  uiScale: number;
  keybinds: KeybindMap;
  unlockedAchievementCount: number;
  totalAchievementCount: number;
  onChangeLanguage: (language: GameLanguage) => void;
  onChangeInputMode: (mode: InputModePreference) => void;
  onChangeBottomHudHints: (enabled: boolean) => void;
  onChangeGraphicsQuality: (mode: GraphicsQualityMode) => void;
  onChangeUiScale: (scale: number) => void;
  onResetUiScale: () => void;
  onChangeKeybinds: (next: KeybindMap) => void;
  onResetKeybinds: () => void;
  onOpenMobileLayoutEditor: () => void;
  onResetMobileLayout: () => void;
  onKeybindCaptureChange?: (capturing: boolean) => void;
  onOpenSoundSettings: () => void;
  onOpenAchievements: () => void;
  onClose: () => void;
}

export const TitleSettingsModal: React.FC<TitleSettingsModalProps> = ({
  open,
  disabledEscape = false,
  language,
  inputModePreference,
  activeControlMode,
  bottomHudHintsEnabled,
  graphicsQuality,
  muted,
  masterVolume,
  uiScale,
  keybinds,
  unlockedAchievementCount,
  totalAchievementCount,
  onChangeLanguage,
  onChangeInputMode,
  onChangeBottomHudHints,
  onChangeGraphicsQuality,
  onChangeUiScale,
  onResetUiScale,
  onChangeKeybinds,
  onResetKeybinds,
  onOpenMobileLayoutEditor,
  onResetMobileLayout,
  onKeybindCaptureChange,
  onOpenSoundSettings,
  onOpenAchievements,
  onClose,
}) => {
  const en = language === 'en';
  const [activeTab, setActiveTab] = useState<SettingsSubTab>('general');
  const [capturingKey, setCapturingKey] = useState(false);

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open || disabledEscape || capturingKey) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, disabledEscape, capturingKey]);

  const handleCaptureChange = (capturing: boolean) => {
    setCapturingKey(capturing);
    onKeybindCaptureChange?.(capturing);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/55 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="title-settings-modal-heading"
        className="ps1-title-panel font-pixel max-h-[92vh] w-full max-w-lg overflow-y-auto p-5 sm:p-6"
      >
        <div className="ps1-title-divider flex items-center justify-between gap-3 border-b-2 pb-3">
          <div className="flex items-center gap-2.5">
            <PixelGearIcon size={22} />
            <h2
              id="title-settings-modal-heading"
              className="text-xl font-bold uppercase tracking-wider text-white [text-shadow:2px_2px_0px_#000000] sm:text-2xl"
            >
              {en ? 'Settings' : 'Configurações'}
            </h2>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onClose();
            }}
            className="ps1-title-btn shrink-0 cursor-pointer px-3 py-1 text-xs font-bold text-white"
          >
            {en ? 'Close' : 'Fechar'}
          </button>
        </div>

        <SettingsTabBar
          language={language}
          activeTab={activeTab}
          onSelectTab={setActiveTab}
        />

        <div className="mt-4 flex flex-col gap-5">
          {activeTab === 'interface' ? (
            <UiScalePanel
              language={language}
              uiScale={uiScale}
              onChangeUiScale={onChangeUiScale}
              onResetUiScale={onResetUiScale}
            />
          ) : activeTab === 'keybinds' ? (
            <KeybindsPanel
              language={language}
              keybinds={keybinds}
              onChangeKeybinds={onChangeKeybinds}
              onResetKeybinds={onResetKeybinds}
              onCaptureActiveChange={handleCaptureChange}
            />
          ) : activeTab === 'mobile' ? (
            <MobileControlsSettingsPanel
              language={language}
              onOpenLayoutEditor={onOpenMobileLayoutEditor}
              onResetMobileLayout={onResetMobileLayout}
            />
          ) : (
            <>
              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm font-bold text-white sm:text-base">
                  <span>{en ? 'Language' : 'Idioma'}</span>
                  <span className="text-xs font-normal text-white/90 sm:text-sm">
                    {en ? 'English' : 'Português (BR)'}
                  </span>
                </div>
                <div
                  className="grid grid-cols-2 gap-2.5"
                  role="group"
                  aria-label={en ? 'Language' : 'Idioma'}
                >
                  {LANGUAGE_OPTIONS.map((opt) => {
                    const selected = language === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={(e) => {
                          e.currentTarget.blur();
                          onChangeLanguage(opt.id);
                        }}
                        className={`${
                          selected ? 'ps1-title-btn-selected' : 'ps1-title-btn'
                        } cursor-pointer px-3 py-2 text-sm font-bold text-white sm:text-base`}
                      >
                        {selected ? '> ' : ''}
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="ps1-title-divider border-t-2 pt-4">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm font-bold text-white sm:text-base">
                  <span>{en ? 'Controls' : 'Controles'}</span>
                  <span className="text-xs font-normal text-white/90 sm:text-sm">
                    {en ? 'Active:' : 'Ativo:'}{' '}
                    {activeControlMode === 'touch'
                      ? en
                        ? 'Touch'
                        : 'Toque (Touch)'
                      : en
                      ? 'Keyboard & Mouse (PC)'
                      : 'Teclado e Mouse (PC)'}
                  </span>
                </div>
                <div
                  className="grid grid-cols-3 gap-2.5"
                  role="group"
                  aria-label={en ? 'Control mode' : 'Modo de controles'}
                >
                  {INPUT_MODE_ORDER.map((mode) => {
                    const selected = inputModePreference === mode;
                    return (
                      <button
                        key={mode}
                        type="button"
                        aria-pressed={selected}
                        onClick={(e) => {
                          e.currentTarget.blur();
                          onChangeInputMode(mode);
                        }}
                        className={`${
                          selected ? 'ps1-title-btn-selected' : 'ps1-title-btn'
                        } cursor-pointer px-2.5 py-2 text-sm font-bold text-white sm:px-3 sm:text-base`}
                      >
                        {selected ? '> ' : ''}
                        {INPUT_MODE_LABELS[mode]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="ps1-title-divider border-t-2 pt-4">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm font-bold text-white sm:text-base">
                  <span>{en ? 'Button Prompts' : 'Dicas de Botões'}</span>
                  <span className="text-xs font-normal text-white/90 sm:text-sm">
                    {bottomHudHintsEnabled
                      ? en
                        ? 'On'
                        : 'Ativadas'
                      : en
                      ? 'Off'
                      : 'Desativadas'}
                  </span>
                </div>
                <div
                  className="grid grid-cols-2 gap-2.5"
                  role="group"
                  aria-label={
                    en ? 'Bottom HUD button prompts' : 'Dicas de botões na parte inferior'
                  }
                >
                  <button
                    type="button"
                    aria-pressed={bottomHudHintsEnabled}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onChangeBottomHudHints(true);
                    }}
                    className={`${
                      bottomHudHintsEnabled ? 'ps1-title-btn-selected' : 'ps1-title-btn'
                    } cursor-pointer px-3 py-2 text-sm font-bold text-white sm:text-base`}
                  >
                    {bottomHudHintsEnabled ? '> ' : ''}
                    {en ? 'On' : 'Ativadas'}
                  </button>
                  <button
                    type="button"
                    aria-pressed={!bottomHudHintsEnabled}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onChangeBottomHudHints(false);
                    }}
                    className={`${
                      !bottomHudHintsEnabled ? 'ps1-title-btn-selected' : 'ps1-title-btn'
                    } cursor-pointer px-3 py-2 text-sm font-bold text-white sm:text-base`}
                  >
                    {!bottomHudHintsEnabled ? '> ' : ''}
                    {en ? 'Off' : 'Desativadas'}
                  </button>
                </div>
              </div>

              <div className="ps1-title-divider border-t-2 pt-4">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm font-bold text-white sm:text-base">
                  <span>{en ? 'Performance' : 'Desempenho'}</span>
                  <span className="text-xs font-normal text-white/90 sm:text-sm">
                    {getGraphicsQualityLabel(graphicsQuality, language)}
                  </span>
                </div>
                <div
                  className="grid grid-cols-3 gap-2.5"
                  role="group"
                  aria-label={en ? 'Graphics performance preset' : 'Qualidade e desempenho gráfico'}
                >
                  {GRAPHICS_QUALITY_ORDER.map((mode) => {
                    const selected = graphicsQuality === mode;
                    return (
                      <button
                        key={mode}
                        type="button"
                        aria-pressed={selected}
                        onClick={(e) => {
                          e.currentTarget.blur();
                          onChangeGraphicsQuality(mode);
                        }}
                        className={`${
                          selected ? 'ps1-title-btn-selected' : 'ps1-title-btn'
                        } cursor-pointer px-2.5 py-2 text-xs font-bold text-white sm:px-3 sm:text-sm`}
                      >
                        {selected ? '> ' : ''}
                        {getGraphicsQualityLabel(mode, language)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="ps1-title-divider border-t-2 pt-4">
                <div className="mb-2 text-sm font-bold text-white sm:text-base">
                  {en ? 'Sound & Audio' : 'Som e Áudio'}
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onOpenSoundSettings();
                  }}
                  className="ps1-title-btn flex w-full cursor-pointer items-center justify-between gap-2 px-4 py-2.5 text-sm font-bold text-white sm:text-base"
                >
                  <span className="inline-flex items-center gap-2">
                    <PixelSpeakerIcon size={18} muted={muted} />
                    <span>{en ? 'Configure Sound' : 'Configurar Som'}</span>
                  </span>
                  <span className={muted ? 'text-[#ff9c9c]' : 'text-[#ffd966]'}>
                    [{muted ? (en ? 'Muted' : 'Mudo') : `${Math.round(masterVolume * 100)}%`}]
                  </span>
                </button>
              </div>

              <div className="ps1-title-divider border-t-2 pt-4">
                <div className="mb-2 text-sm font-bold text-white sm:text-base">
                  {en ? 'Achievements' : 'Conquistas'}
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onOpenAchievements();
                  }}
                  className="ps1-title-btn flex w-full cursor-pointer items-center justify-between gap-2 px-4 py-2.5 text-sm font-bold text-[#ffd966] sm:text-base"
                >
                  <span className="inline-flex items-center gap-2">
                    <PixelTrophyIcon
                      size={18}
                      gold={unlockedAchievementCount > 0}
                    />
                    <span>{en ? 'View Achievements' : 'Ver Conquistas'}</span>
                  </span>
                  <span>
                    ({unlockedAchievementCount}/{totalAchievementCount})
                  </span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
