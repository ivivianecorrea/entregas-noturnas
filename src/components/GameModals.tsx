import React, { useState } from 'react';
import { BADGE_DEFINITIONS } from '../game/achievements';
import { type GameLanguage } from '../game/i18n';
import { INPUT_MODE_LABELS } from '../game/inputMode';
import type { KeybindMap } from '../game/keybinds';
import { getGraphicsQualityLabel } from '../game/ps1Config';
import { getDeliveredTodayCount } from '../game/tutorialSystem';
import type { HudSnapshot } from '../game/types';
import {
  KeybindsPanel,
  MobileControlsSettingsPanel,
  SettingsTabBar,
  type SettingsSubTab,
  UiScalePanel,
} from './ControlSettingsPanels';
import { PixelTrophyIcon } from './PixelBadgeIcon';
import { PixelCoopIcon } from './CoopModal';
import { PixelSpeakerIcon } from './SoundSettingsModal';

interface GameModalsProps {
  hud: HudSnapshot;
  uiScale: number;
  keybinds: KeybindMap;
  onChangeUiScale: (scale: number) => void;
  onResetUiScale: () => void;
  onChangeKeybinds: (next: KeybindMap) => void;
  onResetKeybinds: () => void;
  onOpenMobileLayoutEditor: () => void;
  onResetMobileLayout: () => void;
  onKeybindCaptureChange?: (capturing: boolean) => void;
  onOpenAchievements: () => void;
  onOpenSoundSettings: () => void;
  onOpenCoop?: () => void;
  onResume: () => void;
  onRestartDay: () => void;
  onNextDay: () => void;
  onReturnTitle: () => void;
  onToggleHeadBob: () => void;
  onTogglePs1Jitter: () => void;
  onToggleBottomHudHints: () => void;
  onCycleInputMode: () => void;
  onCycleGraphicsQuality: () => void;
  onChangeLanguage: (language: GameLanguage) => void;
}

export const GameModals: React.FC<GameModalsProps> = ({
  hud,
  uiScale,
  keybinds,
  onChangeUiScale,
  onResetUiScale,
  onChangeKeybinds,
  onResetKeybinds,
  onOpenMobileLayoutEditor,
  onResetMobileLayout,
  onKeybindCaptureChange,
  onOpenAchievements,
  onOpenSoundSettings,
  onOpenCoop,
  onResume,
  onRestartDay,
  onNextDay,
  onReturnTitle,
  onToggleHeadBob,
  onTogglePs1Jitter,
  onToggleBottomHudHints,
  onCycleInputMode,
  onCycleGraphicsQuality,
  onChangeLanguage,
}) => {
  const lang = hud.settings.language;
  const en = lang === 'en';
  const isTouch = hud.activeControlMode === 'touch';
  const qualityMode = hud.settings.graphicsQuality ?? 'high';
  const [pauseTab, setPauseTab] = useState<SettingsSubTab>('general');

  if (hud.mode === 'paused') {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/48 p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pause-title"
          className="ps1-title-panel font-pixel max-h-[94vh] w-full max-w-[min(96vw,34rem)] overflow-y-auto p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="pause-title"
              className="text-2xl font-bold uppercase tracking-wider text-white [text-shadow:2px_2px_0px_#000000]"
            >
              {en ? 'Paused' : 'Pausa'}
            </h2>
          </div>

          <SettingsTabBar
            language={lang}
            activeTab={pauseTab}
            onSelectTab={setPauseTab}
          />

          <div className="ps1-title-divider mt-4 flex flex-col gap-3 border-y-2 py-4">
            {pauseTab === 'interface' ? (
              <UiScalePanel
                language={lang}
                uiScale={uiScale}
                onChangeUiScale={onChangeUiScale}
                onResetUiScale={onResetUiScale}
              />
            ) : pauseTab === 'keybinds' ? (
              <KeybindsPanel
                language={lang}
                keybinds={keybinds}
                onChangeKeybinds={onChangeKeybinds}
                onResetKeybinds={onResetKeybinds}
                onCaptureActiveChange={onKeybindCaptureChange}
              />
            ) : pauseTab === 'mobile' ? (
              <MobileControlsSettingsPanel
                language={lang}
                onOpenLayoutEditor={onOpenMobileLayoutEditor}
                onResetMobileLayout={onResetMobileLayout}
              />
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onChangeLanguage(en ? 'pt-BR' : 'en')}
                  className="ps1-title-btn flex cursor-pointer items-center justify-between gap-2 px-4 py-2.5 text-base font-bold text-white [text-shadow:2px_2px_0px_#000000]"
                >
                  <span>&gt; {en ? 'Language' : 'Idioma'}</span>
                  <span className="text-[#ffd966]">
                    [{en ? 'English' : 'Português (BR)'}]
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onCycleInputMode}
                  className="ps1-title-btn flex cursor-pointer items-center justify-between gap-2 px-4 py-2.5 text-base font-bold text-white [text-shadow:2px_2px_0px_#000000]"
                >
                  <span>&gt; {en ? 'Controls' : 'Controles'}</span>
                  <span>
                    [
                    {hud.settings.inputModePreference === 'auto'
                      ? `Auto (${hud.activeControlMode === 'touch' ? 'Touch' : 'PC'})`
                      : INPUT_MODE_LABELS[hud.settings.inputModePreference]}
                    ]
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onToggleHeadBob}
                  className="ps1-title-btn flex cursor-pointer items-center justify-between px-4 py-2.5 text-base font-bold text-white [text-shadow:2px_2px_0px_#000000]"
                >
                  <span>
                    {hud.settings.headBobEnabled ? '> ' : ''}
                    {en ? 'Head Bobbing' : 'Balanço da Câmera'}
                    {isTouch ? '' : ' ([B])'}
                  </span>
                  <span>
                    {hud.settings.headBobEnabled
                      ? en
                        ? '[On]'
                        : '[Ligado]'
                      : en
                      ? '[Off]'
                      : '[Desligado]'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onOpenSoundSettings}
                  className="ps1-title-btn flex cursor-pointer items-center justify-between gap-2 px-4 py-2.5 text-base font-bold text-white [text-shadow:2px_2px_0px_#000000]"
                >
                  <span className="inline-flex items-center gap-2">
                    <PixelSpeakerIcon size={18} muted={hud.settings.muted} />
                    <span>{en ? 'Sound & Audio Settings' : 'Configurar Som e Áudio'}</span>
                  </span>
                  <span className={hud.settings.muted ? 'text-[#ff9c9c]' : 'text-[#ffd966]'}>
                    [
                    {hud.settings.muted
                      ? en
                        ? 'Muted'
                        : 'Mudo'
                      : `${Math.round(hud.settings.masterVolume * 100)}%`}
                    ]
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onTogglePs1Jitter}
                  className="ps1-title-btn flex cursor-pointer items-center justify-between px-4 py-2.5 text-base font-bold text-white [text-shadow:2px_2px_0px_#000000]"
                >
                  <span>
                    {hud.settings.ps1JitterEnabled ? '> ' : ''}
                    {en ? 'PS1 Vertex Jitter' : 'Tremor de Vértices PS1'}
                  </span>
                  <span>
                    {hud.settings.ps1JitterEnabled
                      ? en
                        ? '[On]'
                        : '[Ligado]'
                      : en
                      ? '[Off]'
                      : '[Desligado]'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onToggleBottomHudHints}
                  className="ps1-title-btn flex cursor-pointer items-center justify-between gap-2 px-4 py-2.5 text-base font-bold text-white [text-shadow:2px_2px_0px_#000000]"
                >
                  <span>
                    {hud.settings.bottomHudHintsEnabled ? '> ' : ''}
                    {en ? 'Button Prompts' : 'Dicas de Botões'}
                  </span>
                  <span
                    className={
                      hud.settings.bottomHudHintsEnabled ? 'text-[#ffd966]' : 'text-white/80'
                    }
                  >
                    {hud.settings.bottomHudHintsEnabled
                      ? en
                        ? '[On]'
                        : '[Ativadas]'
                      : en
                      ? '[Off]'
                      : '[Desativadas]'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onCycleGraphicsQuality}
                  className="ps1-title-btn flex cursor-pointer items-center justify-between gap-2 px-4 py-2.5 text-base font-bold text-white [text-shadow:2px_2px_0px_#000000]"
                >
                  <span>&gt; {en ? 'Performance' : 'Desempenho'}</span>
                  <span className={qualityMode === 'low' ? 'text-[#9effb5]' : 'text-[#ffd966]'}>
                    [{getGraphicsQualityLabel(qualityMode, lang)}]
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onOpenAchievements}
                  className="ps1-title-btn flex cursor-pointer items-center justify-between gap-2 px-4 py-2.5 text-base font-bold text-[#ffd966] [text-shadow:2px_2px_0px_#000000]"
                >
                  <span className="inline-flex items-center gap-2">
                    <PixelTrophyIcon
                      size={18}
                      gold={hud.achievements.unlockedIds.length > 0}
                    />
                    <span>{en ? 'Achievements' : 'Conquistas'}</span>
                  </span>
                  <span>
                    [{hud.achievements.unlockedIds.length}/{BADGE_DEFINITIONS.length}]
                  </span>
                </button>
                {onOpenCoop && (
                  <button
                    type="button"
                    data-coop-open="true"
                    onClick={onOpenCoop}
                    className="ps1-title-btn flex cursor-pointer items-center justify-between gap-2 px-4 py-2.5 text-base font-bold text-white [text-shadow:2px_2px_0px_#000000]"
                  >
                    <span className="inline-flex items-center gap-2">
                      <PixelCoopIcon size={18} connected={Boolean(hud.coop?.peerConnected)} />
                      <span>{en ? 'Online Co-op' : 'Co-op Online'}</span>
                    </span>
                    <span className={hud.coop?.peerConnected ? 'text-[#5cf2df]' : 'text-white/80'}>
                      [
                      {hud.coop?.peerConnected
                        ? '2/2'
                        : hud.coop?.phase === 'hosting'
                        ? hud.coop.roomCode
                        : en
                        ? 'Off'
                        : 'Off'}
                      ]
                    </span>
                  </button>
                )}
              </>
            )}
          </div>

          <div className="mt-5 flex flex-col gap-3">
            <button
              type="button"
              onClick={onResume}
              className="ps1-title-btn-selected cursor-pointer px-5 py-3 text-lg font-bold text-white [text-shadow:2px_2px_0px_#000000]"
            >
              &gt; {en ? 'Resume Game' : 'Continuar Jogo'}
            </button>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={onRestartDay}
                className="ps1-title-btn cursor-pointer px-4 py-2.5 text-base font-bold text-white [text-shadow:2px_2px_0px_#000000]"
              >
                {en ? 'Restart Day' : 'Reiniciar Dia'}
              </button>
              <button
                type="button"
                onClick={onReturnTitle}
                className="ps1-title-btn cursor-pointer px-4 py-2.5 text-base font-bold text-white [text-shadow:2px_2px_0px_#000000]"
              >
                {en ? 'Main Title' : 'Sair ao Título'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (hud.mode === 'gameover') {
    const isVictory = hud.outcome === 'day_complete';
    const deliveredCount = getDeliveredTodayCount({
      day: hud.day,
      deliveries: hud.deliveries,
      deliveredTodayCount: hud.dayDeliveriesCount,
      orderHistory: hud.orderHistory,
    });

    const panelClass = 'ps1-title-panel';
    const dividerClass = 'ps1-title-divider';
    const boxClass = 'ps1-title-box';
    const primaryBtnClass = 'ps1-title-btn-selected';
    const secondaryBtnClass = 'ps1-title-btn';

    return (
      <div
        className={`fixed inset-0 z-30 flex items-center justify-center p-4 ${
          isVictory ? 'bg-black/48' : 'bg-black/58'
        }`}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="outcome-title"
          className={`${panelClass} font-pixel w-full max-w-lg p-6 sm:p-7`}
        >
          {!isVictory && (
            <div className="mb-1 text-base font-bold uppercase tracking-wider text-white">
              {en ? `End of Night · Day ${hud.day}` : `Fim da Noite · Dia ${hud.day}`}
            </div>
          )}
          <h2 id="outcome-title" className="text-2xl font-bold text-white">
            {isVictory
              ? en
                ? `Day ${hud.day} Completed`
                : `Dia ${hud.day} Concluído`
              : hud.outcome === 'oil_depleted'
              ? en
                ? 'The Lantern Went Out'
                : 'O Lampião se Apagou'
              : en
              ? 'Swallowed by the Forest'
              : 'Engolido pela Floresta'}
          </h2>
          <p className="mt-2 text-base leading-relaxed text-white">
            {isVictory
              ? hud.activeContractOrderId
                ? en
                  ? 'You rested inside the cabin until the next afternoon. Your active contract stays saved and awaits dusk.'
                  : 'Você descansou na cabana até a tarde seguinte. Seu contrato em andamento permanece salvo e aguarda o anoitecer.'
                : en
                ? 'You rested inside the cabin until early next afternoon, ready for another night run.'
                : 'Você descansou na cabana até o início da tarde seguinte, pronto para uma nova jornada.'
              : hud.outcome === 'oil_depleted'
              ? en
                ? 'With no oil left in the lantern, the night mist swallowed the trail.'
                : 'Sem óleo no lampião, a névoa noturna engoliu a trilha.'
              : en
              ? 'The forest creatures dragged you off the trail and your vitality ran dry.'
              : 'As criaturas da mata arrastaram você para longe da estrada e sua vitalidade zerou.'}
          </p>

          <div className={`mt-5 border-y-2 ${dividerClass} py-4 text-center`}>
            {isVictory ? (
              <div className={`${boxClass} w-full px-4 py-3.5 text-center`}>
                <div className="text-base text-white">{en ? 'Deliveries' : 'Entregas'}</div>
                <div className="mt-1 text-2xl font-bold text-white">{deliveredCount}</div>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-3">
                <div className={`${boxClass} p-3`}>
                  <div className="text-base text-white">{en ? 'Deliveries' : 'Entregas'}</div>
                  <div className="mt-1 text-xl font-bold text-white">{deliveredCount}</div>
                </div>
                <div className={`${boxClass} p-3`}>
                  <div className="text-base text-white">{en ? 'Score' : 'Pontuação'}</div>
                  <div className="mt-1 text-xl font-bold text-white">{hud.score}</div>
                </div>
                <div className={`${boxClass} p-3`}>
                  <div className="text-base text-white">{en ? 'Best' : 'Recorde'}</div>
                  <div className="mt-1 text-xl font-bold text-white">{hud.bestScore}</div>
                </div>
              </div>
            )}
          </div>

          {isVictory && (hud.lastTutorialDayRewardText || hud.tutorialRewardGranted) && (
            <div
              className={`${boxClass} mt-4 px-4 py-2.5 text-center text-base font-bold text-[#a7f3d0]`}
            >
              {hud.lastTutorialDayRewardText
                ? `${hud.lastTutorialDayRewardText} (${en ? 'Balance' : 'Saldo'}: ${hud.barkCoins})`
                : en
                ? `Tutorial Complete: +20 bark coins reward! (Balance: ${hud.barkCoins})`
                : `Tutorial Concluído: +20 moedas de casca de recompensa! (Saldo: ${hud.barkCoins})`}
            </div>
          )}

          {isVictory && hud.pendingCold && (
            <div
              className={`${boxClass} mt-4 px-4 py-2.5 text-center text-sm font-bold text-[#bfe6ff]`}
            >
              {en
                ? 'You caught too much rain and chill today — you may wake up with a cold tomorrow.'
                : 'Você pegou chuva e friagem demais hoje — pode acordar resfriado amanhã.'}
            </div>
          )}

          <div className="mt-5 flex flex-col gap-3">
            <button
              type="button"
              data-start="true"
              onClick={isVictory ? onNextDay : onRestartDay}
              className={`${primaryBtnClass} cursor-pointer px-5 py-3 text-lg font-bold`}
            >
              &gt;{' '}
              {isVictory
                ? en
                  ? 'Wake Next Afternoon'
                  : 'Acordar na Tarde Seguinte'
                : en
                ? `Restart Day ${hud.day}`
                : `Reiniciar Dia ${hud.day}`}
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className={`${secondaryBtnClass} cursor-pointer px-4 py-2.5 text-base font-bold`}
            >
              {en ? 'Return to Title' : 'Voltar ao Título'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};
