import React from 'react';
import type { AuthAccountSummary } from '../game/cloudSave';
import { DIFFICULTY_ORDER, DIFFICULTY_PROFILES } from '../game/difficulty';
import {
  getDifficultyCopy,
  LANGUAGE_OPTIONS,
  type GameLanguage,
} from '../game/i18n';
import type { ActiveControlMode, DifficultyId } from '../game/types';
import { PixelGearIcon } from './PixelGearIcon';

interface TitleScreenProps {
  bestScore: number;
  difficulty: DifficultyId;
  language: GameLanguage;
  activeControlMode: ActiveControlMode;
  authReady: boolean;
  account: AuthAccountSummary | null;
  savedRunDay: number | null;
  onChangeDifficulty: (difficulty: DifficultyId) => void;
  onChangeLanguage: (language: GameLanguage) => void;
  onContinueSaved?: () => void;
  onStart: () => void;
  onOpenSettings: () => void;
  onOpenAuth: () => void;
  onLogout: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  bestScore,
  difficulty,
  language,
  activeControlMode,
  authReady,
  account,
  savedRunDay,
  onChangeDifficulty,
  onChangeLanguage,
  onContinueSaved,
  onStart,
  onOpenSettings,
  onOpenAuth,
  onLogout,
}) => {
  const en = language === 'en';
  const activeProfile = getDifficultyCopy(
    difficulty,
    language,
    DIFFICULTY_PROFILES[difficulty]
  );
  const isTouch = activeControlMode === 'touch';

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between overflow-y-auto touch-pan-y bg-gradient-to-r from-[#120b06]/88 via-[#120b06]/55 to-transparent p-4 sm:p-12">
      <div className="ps1-wood-panel max-w-xl p-5 sm:mt-6 sm:p-8">
        <div className="border-b-2 ps1-wood-divider pb-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h1 className="text-2xl font-bold tracking-wider text-white sm:text-4xl">
              {en ? 'NIGHT DELIVERIES' : 'ENTREGAS NOTURNAS'}
            </h1>
            <div
              className="flex shrink-0 items-center gap-1.5"
              role="group"
              aria-label={en ? 'Language selector' : 'Seletor de idioma'}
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
                      selected ? 'ps1-wood-btn-selected' : 'ps1-wood-btn'
                    } cursor-pointer px-2.5 py-1 text-xs font-bold text-white`}
                  >
                    {opt.short}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-stretch gap-2.5">
            <div className="ps1-wood-box flex min-w-[210px] flex-1 flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs sm:text-sm">
              <span className="truncate font-bold text-white">
                {!authReady
                  ? en
                    ? 'Checking session...'
                    : 'A verificar sessão...'
                  : account
                  ? en
                    ? `Account: ${account.displayName}`
                    : `Conta: ${account.displayName}`
                  : en
                  ? 'Guest Mode (Local)'
                  : 'Modo Convidado (Local)'}
              </span>
              {authReady && (
                account ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onLogout();
                    }}
                    className="ps1-wood-btn cursor-pointer px-2.5 py-1 text-xs font-bold text-[#ffd966]"
                  >
                    {en ? 'Sign Out' : 'Sair'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onOpenAuth();
                    }}
                    className="ps1-wood-btn cursor-pointer px-2.5 py-1 text-xs font-bold text-[#ffd966]"
                  >
                    {en ? 'Sign In / Register' : 'Entrar / Registar'}
                  </button>
                )
              )}
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenSettings();
              }}
              aria-label={en ? 'Settings' : 'Configurações'}
              className="ps1-wood-btn inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap px-3.5 py-2 text-xs font-bold text-white sm:text-sm"
            >
              <PixelGearIcon size={18} />
              <span>{en ? 'Settings' : 'Configurações'}</span>
            </button>
          </div>
        </div>

        <p className="mt-4 mb-4 text-sm leading-relaxed text-white sm:mt-5 sm:mb-5 sm:text-lg">
          {en
            ? 'Brew your potions by afternoon in the cabin, top off your lantern oil, and ride the giant dragonfly through the night woods to the valley towns.'
            : 'Prepare suas poções à tarde na cabana, abasteça o óleo do lampião e voe com a libélula gigante pela floresta noturna até as vilas do vale.'}
        </p>

        <div className="mb-5 sm:mb-6">
          <div className="mb-2 text-sm font-bold text-white sm:text-base">
            {en ? 'Difficulty' : 'Dificuldade'}
          </div>
          <div
            className="grid grid-cols-3 gap-2.5"
            role="group"
            aria-label={en ? 'Difficulty selector' : 'Seletor de dificuldade'}
          >
            {DIFFICULTY_ORDER.map((id) => {
              const profile = getDifficultyCopy(id, language, DIFFICULTY_PROFILES[id]);
              const selected = difficulty === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={selected}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onChangeDifficulty(id);
                  }}
                  className={`${
                    selected ? 'ps1-wood-btn-selected' : 'ps1-wood-btn'
                  } cursor-pointer px-2.5 py-2 text-sm font-bold text-white sm:px-3 sm:text-base`}
                >
                  {selected ? '> ' : ''}
                  {profile.label}
                </button>
              );
            })}
          </div>
          <div className="ps1-wood-box mt-2 px-3 py-2 text-xs leading-snug text-white sm:mt-2.5 sm:text-base">
            {activeProfile.cycleSummary} · {activeProfile.monsterSummary}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3.5 sm:gap-4">
          {savedRunDay !== null && onContinueSaved ? (
            <>
              <button
                type="button"
                data-start="true"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onContinueSaved();
                }}
                className="ps1-wood-btn-selected cursor-pointer px-5 py-2.5 text-base font-bold tracking-wide sm:px-6 sm:py-3 sm:text-lg"
              >
                &gt; {en ? `Continue (Day ${savedRunDay})` : `Continuar (Dia ${savedRunDay})`}
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onStart();
                }}
                className="ps1-wood-btn cursor-pointer px-4 py-2.5 text-sm font-bold tracking-wide sm:px-5 sm:py-3 sm:text-base"
              >
                {en ? 'New Shift' : 'Novo Turno'}
              </button>
            </>
          ) : (
            <button
              type="button"
              data-start="true"
              onClick={(e) => {
                e.currentTarget.blur();
                onStart();
              }}
              className="ps1-wood-btn cursor-pointer px-5 py-2.5 text-base font-bold tracking-wide sm:px-6 sm:py-3 sm:text-lg"
            >
              &gt; {en ? 'Start Shift' : 'Iniciar Turno'}
            </button>
          )}

          {bestScore > 0 && (
            <span className="text-sm font-bold text-white sm:text-lg">
              {en ? 'Best:' : 'Recorde:'} {bestScore} pts
            </span>
          )}
        </div>
      </div>

      <div className="ps1-hud-text mt-4 max-w-5xl self-start text-xs font-bold sm:text-base">
        {isTouch
          ? en
            ? 'Stick Move/Fly · Drag Screen Look · Interact · Jump/Ascend · Oil, Backpack, List & Map in corners'
            : 'Analógico Mover/Voar · Arraste a tela Olhar · Interagir · Pular/Subir · Óleo, Mochila, Lista e Mapa nos cantos'
          : en
          ? 'WASD Move · Shift Sprint · Space Jump · E Interact · R Oil · 1 Backpack · 2 List · 3 Map · 5 Box · Esc Pause'
          : 'WASD Mover · Shift Correr · Espaço Pular · E Interagir · R Óleo · 1 Mochila · 2 Lista · 3 Mapa · 5 Caixa · Esc Pausar'}
      </div>
    </div>
  );
};
