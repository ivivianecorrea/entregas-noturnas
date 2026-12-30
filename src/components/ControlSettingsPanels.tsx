import React, { useEffect, useState } from 'react';
import type { GameLanguage } from '../game/i18n';
import {
  applyKeybindChange,
  formatKeybindLabel,
  getKeybindActionLabel,
  isValidKeybindCode,
  KEYBIND_ACTION_ORDER,
  type KeybindAction,
  type KeybindMap,
} from '../game/keybinds';
import {
  formatUiScalePercent,
  UI_SCALE_DEFAULT,
  UI_SCALE_MAX,
  UI_SCALE_MIN,
  UI_SCALE_PRESETS,
  UI_SCALE_STEP,
} from '../game/uiScale';

export type SettingsSubTab = 'general' | 'interface' | 'keybinds' | 'mobile';

interface SettingsTabBarProps {
  language: GameLanguage;
  activeTab: SettingsSubTab;
  onSelectTab: (tab: SettingsSubTab) => void;
}

export const SettingsTabBar: React.FC<SettingsTabBarProps> = ({
  language,
  activeTab,
  onSelectTab,
}) => {
  const en = language === 'en';
  const tabs: Array<{ id: SettingsSubTab; label: string }> = [
    { id: 'general', label: en ? 'General' : 'Geral' },
    { id: 'interface', label: en ? 'Interface' : 'Interface' },
    { id: 'keybinds', label: en ? 'Keybinds' : 'Atalhos (PC)' },
    { id: 'mobile', label: en ? 'Mobile' : 'Mobile' },
  ];

  return (
    <div
      className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-4"
      role="tablist"
      aria-label={en ? 'Settings categories' : 'Categorias de configurações'}
    >
      {tabs.map((tab) => {
        const selected = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={(e) => {
              e.currentTarget.blur();
              onSelectTab(tab.id);
            }}
            className={`${
              selected ? 'ps1-title-btn-selected' : 'ps1-title-btn'
            } cursor-pointer px-2 py-1.5 text-xs font-bold text-white sm:text-sm`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
};

interface UiScalePanelProps {
  language: GameLanguage;
  uiScale: number;
  onChangeUiScale: (scale: number) => void;
  onResetUiScale: () => void;
}

export const UiScalePanel: React.FC<UiScalePanelProps> = ({
  language,
  uiScale,
  onChangeUiScale,
  onResetUiScale,
}) => {
  const en = language === 'en';
  return (
    <div className="flex flex-col gap-4">
      <div>
        <div className="mb-2 flex items-center justify-between gap-2 text-sm font-bold text-white sm:text-base">
          <span>{en ? 'Interface Scale' : 'Escala da Interface'}</span>
          <span className="text-[#ffd966]">{formatUiScalePercent(uiScale)}</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-white/80">75%</span>
          <input
            type="range"
            min={UI_SCALE_MIN}
            max={UI_SCALE_MAX}
            step={UI_SCALE_STEP}
            value={uiScale}
            aria-label={en ? 'Interface Scale' : 'Escala da Interface'}
            onChange={(e) => onChangeUiScale(Number(e.target.value))}
            className="flex-1 cursor-pointer accent-[#ffd966]"
          />
          <span className="text-xs text-white/80">130%</span>
        </div>
      </div>

      <div className="grid grid-cols-5 gap-1.5">
        {UI_SCALE_PRESETS.map((preset) => {
          const active = Math.abs(uiScale - preset) < 0.01;
          return (
            <button
              key={preset}
              type="button"
              onClick={() => onChangeUiScale(preset)}
              className={`${
                active ? 'ps1-title-btn-selected' : 'ps1-title-btn'
              } cursor-pointer px-1.5 py-1.5 text-xs font-bold text-white`}
            >
              {Math.round(preset * 100)}%
            </button>
          );
        })}
      </div>

      <div className="ps1-title-divider border-t-2 pt-3">
        <div className="mb-2 text-xs text-white/90 sm:text-sm">
          {en
            ? 'Adjusts HUD, menus, and dialogs immediately without clipping screen edges.'
            : 'Ajusta o HUD, menus e modais imediatamente sem cortar as bordas da tela.'}
        </div>
        <button
          type="button"
          disabled={Math.abs(uiScale - UI_SCALE_DEFAULT) < 0.01}
          onClick={onResetUiScale}
          className="ps1-title-btn cursor-pointer px-3 py-2 text-xs font-bold text-white disabled:cursor-default disabled:opacity-45 sm:text-sm"
        >
          {en ? 'Reset Scale (100%)' : 'Restaurar Escala (100%)'}
        </button>
      </div>
    </div>
  );
};

interface KeybindsPanelProps {
  language: GameLanguage;
  keybinds: KeybindMap;
  onChangeKeybinds: (next: KeybindMap) => void;
  onResetKeybinds: () => void;
  onCaptureActiveChange?: (capturing: boolean) => void;
}

export const KeybindsPanel: React.FC<KeybindsPanelProps> = ({
  language,
  keybinds,
  onChangeKeybinds,
  onResetKeybinds,
  onCaptureActiveChange,
}) => {
  const en = language === 'en';
  const [capturingAction, setCapturingAction] = useState<KeybindAction | null>(null);
  const [pendingConflict, setPendingConflict] = useState<{
    action: KeybindAction;
    code: string;
    conflictAction: KeybindAction;
  } | null>(null);

  useEffect(() => {
    onCaptureActiveChange?.(capturingAction !== null || pendingConflict !== null);
    return () => {
      onCaptureActiveChange?.(false);
    };
  }, [capturingAction, pendingConflict, onCaptureActiveChange]);

  useEffect(() => {
    if (!capturingAction) return;
    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape') {
        setCapturingAction(null);
        return;
      }
      if (!isValidKeybindCode(e.code)) {
        return;
      }
      const res = applyKeybindChange(keybinds, capturingAction, e.code, false);
      if (res.conflictAction && !res.changed) {
        setPendingConflict({
          action: capturingAction,
          code: e.code,
          conflictAction: res.conflictAction,
        });
        setCapturingAction(null);
        return;
      }
      if (res.changed) {
        onChangeKeybinds(res.keybinds);
      }
      setCapturingAction(null);
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [capturingAction, keybinds, onChangeKeybinds]);

  const confirmReplaceConflict = () => {
    if (!pendingConflict) return;
    const res = applyKeybindChange(
      keybinds,
      pendingConflict.action,
      pendingConflict.code,
      true
    );
    if (res.changed) {
      onChangeKeybinds(res.keybinds);
    }
    setPendingConflict(null);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="text-xs text-white/90 sm:text-sm">
        {capturingAction
          ? en
            ? `Press a key for "${getKeybindActionLabel(capturingAction, language)}" (ESC to cancel)...`
            : `Pressione uma tecla para "${getKeybindActionLabel(capturingAction, language)}" (ESC cancela)...`
          : en
          ? 'Click an action to assign a new key.'
          : 'Clique em uma ação para escolher outra tecla.'}
      </div>

      {pendingConflict && (
        <div className="border-2 border-[#ffb86c] bg-[#4a2608]/95 p-3 text-xs text-white sm:text-sm">
          <div className="font-bold text-[#ffd966]">
            {en ? 'Key already in use!' : 'Tecla já está em uso!'}
          </div>
          <div className="mt-1">
            {en
              ? `${formatKeybindLabel(pendingConflict.code, language)} is bound to "${getKeybindActionLabel(pendingConflict.conflictAction, language)}". Replace and swap?`
              : `${formatKeybindLabel(pendingConflict.code, language)} já está em "${getKeybindActionLabel(pendingConflict.conflictAction, language)}". Deseja substituir e trocar?`}
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={confirmReplaceConflict}
              className="ps1-title-btn-selected cursor-pointer px-3 py-1.5 text-xs font-bold text-white"
            >
              {en ? 'Replace' : 'Substituir'}
            </button>
            <button
              type="button"
              onClick={() => setPendingConflict(null)}
              className="ps1-title-btn cursor-pointer px-3 py-1.5 text-xs font-bold text-white"
            >
              {en ? 'Cancel' : 'Cancelar'}
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        {KEYBIND_ACTION_ORDER.map((action) => {
          const isCapturing = capturingAction === action;
          return (
            <button
              key={action}
              type="button"
              onClick={() => {
                setPendingConflict(null);
                setCapturingAction(isCapturing ? null : action);
              }}
              className={`${
                isCapturing ? 'ps1-title-btn-selected' : 'ps1-title-btn'
              } flex cursor-pointer items-center justify-between gap-2 px-3 py-2 text-xs font-bold text-white sm:text-sm`}
            >
              <span className="truncate">{getKeybindActionLabel(action, language)}</span>
              <span className={isCapturing ? 'text-[#ffe885]' : 'text-[#ffd966]'}>
                {isCapturing
                  ? en
                    ? '[Press key...]'
                    : '[Pressione...]'
                  : `[${formatKeybindLabel(keybinds[action], language)}]`}
              </span>
            </button>
          );
        })}
      </div>

      <div className="ps1-title-divider border-t-2 pt-3">
        <button
          type="button"
          onClick={() => {
            setCapturingAction(null);
            setPendingConflict(null);
            onResetKeybinds();
          }}
          className="ps1-title-btn w-full cursor-pointer px-3 py-2 text-xs font-bold text-white sm:text-sm"
        >
          {en ? 'Restore default keybinds' : 'Restaurar atalhos padrão'}
        </button>
      </div>
    </div>
  );
};

interface MobileControlsSettingsPanelProps {
  language: GameLanguage;
  onOpenLayoutEditor: () => void;
  onResetMobileLayout: () => void;
}

export const MobileControlsSettingsPanel: React.FC<MobileControlsSettingsPanelProps> = ({
  language,
  onOpenLayoutEditor,
  onResetMobileLayout,
}) => {
  const en = language === 'en';
  return (
    <div className="flex flex-col gap-4">
      <div className="text-xs text-white/90 sm:text-sm">
        {en
          ? 'Reposition, resize, and adjust opacity of the joystick and action buttons. Camera look supports independent multi-touch.'
          : 'Reposicione, ajuste o tamanho e a opacidade do analógico e dos botões. Girar a câmera usa multi-touch independente.'}
      </div>

      <button
        type="button"
        onClick={onOpenLayoutEditor}
        className="ps1-title-btn-selected w-full cursor-pointer px-4 py-3 text-sm font-bold text-white sm:text-base"
      >
        &gt; {en ? 'Edit controls layout' : 'Editar layout dos controles'}
      </button>

      <div className="ps1-title-divider border-t-2 pt-3">
        <button
          type="button"
          onClick={onResetMobileLayout}
          className="ps1-title-btn w-full cursor-pointer px-3 py-2 text-xs font-bold text-white sm:text-sm"
        >
          {en ? 'Reset default layout' : 'Restaurar padrão'}
        </button>
      </div>
    </div>
  );
};
