import React, { useEffect, useRef, useState } from 'react';
import type { AuthAccountSummary } from '../game/cloudSave';
import { DIFFICULTY_ORDER, DIFFICULTY_PROFILES } from '../game/difficulty';
import {
  getDifficultyCopy,
  type GameLanguage,
} from '../game/i18n';
import type { ActiveControlMode, DifficultyId } from '../game/types';
import { PixelGearIcon } from './PixelGearIcon';

interface TitleScreenProps {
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
  coopConnected?: boolean;
  onOpenCoop?: () => void;
}

const PixelProfileIcon: React.FC<{ size?: number; connected?: boolean }> = ({
  size = 20,
  connected = false,
}) => {
  const fill = connected ? '#ffd966' : '#ffffff';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className="block shrink-0 drop-shadow-[2px_2px_0px_#000000]"
      aria-hidden="true"
    >
      {/* Head */}
      <rect x="6" y="2" width="4" height="5" fill={fill} />
      <rect x="5" y="3" width="6" height="3" fill={fill} />
      {/* Shoulders & torso */}
      <rect x="4" y="9" width="8" height="2" fill={fill} />
      <rect x="3" y="10" width="10" height="4" fill={fill} />
      <rect x="2" y="12" width="12" height="2" fill={fill} />
    </svg>
  );
};

const PixelGlobeIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    shapeRendering="crispEdges"
    className="block shrink-0 drop-shadow-[2px_2px_0px_#000000]"
    aria-hidden="true"
  >
    {/* Outer ring */}
    <rect x="5" y="2" width="6" height="1" fill="#ffffff" />
    <rect x="3" y="3" width="2" height="1" fill="#ffffff" />
    <rect x="11" y="3" width="2" height="1" fill="#ffffff" />
    <rect x="3" y="4" width="1" height="1" fill="#ffffff" />
    <rect x="12" y="4" width="1" height="1" fill="#ffffff" />
    <rect x="2" y="5" width="1" height="6" fill="#ffffff" />
    <rect x="13" y="5" width="1" height="6" fill="#ffffff" />
    <rect x="3" y="11" width="1" height="1" fill="#ffffff" />
    <rect x="12" y="11" width="1" height="1" fill="#ffffff" />
    <rect x="3" y="12" width="2" height="1" fill="#ffffff" />
    <rect x="11" y="12" width="2" height="1" fill="#ffffff" />
    <rect x="5" y="13" width="6" height="1" fill="#ffffff" />
    {/* Latitude lines */}
    <rect x="4" y="5" width="8" height="1" fill="#ffffff" />
    <rect x="3" y="8" width="10" height="1" fill="#ffffff" />
    <rect x="4" y="11" width="8" height="1" fill="#ffffff" />
    {/* Longitude meridians */}
    <rect x="7" y="3" width="2" height="10" fill="#ffffff" />
    <rect x="5" y="4" width="1" height="8" fill="#ffffff" />
    <rect x="10" y="4" width="1" height="8" fill="#ffffff" />
  </svg>
);

export const TitleScreen: React.FC<TitleScreenProps> = ({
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
  coopConnected = false,
  onOpenCoop,
}) => {
  const en = language === 'en';
  const activeProfile = getDifficultyCopy(
    difficulty,
    language,
    DIFFICULTY_PROFILES[difficulty]
  );
  const isTouch = activeControlMode === 'touch';
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const utilityRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!account) {
      setAccountMenuOpen((prev) => (prev ? false : prev));
    }
  }, [account]);

  useEffect(() => {
    if (!accountMenuOpen) return;
    const handlePointer = (e: PointerEvent) => {
      if (utilityRef.current && !utilityRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAccountMenuOpen(false);
      }
    };
    window.addEventListener('pointerdown', handlePointer);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('pointerdown', handlePointer);
      window.removeEventListener('keydown', handleKey);
    };
  }, [accountMenuOpen]);

  const handleProfileClick = () => {
    if (account) {
      setAccountMenuOpen((prev) => !prev);
      return;
    }
    onOpenAuth();
  };

  const handleLanguageToggle = () => {
    onChangeLanguage(language === 'pt-BR' ? 'en' : 'pt-BR');
  };

  const profileAriaLabel = !authReady
    ? en
      ? 'Checking account session'
      : 'A verificar sessão'
    : account
    ? en
      ? `Account: ${account.displayName}`
      : `Conta: ${account.displayName}`
    : en
    ? 'Sign In / Profile'
    : 'Entrar / Perfil';

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between overflow-y-auto touch-pan-y bg-gradient-to-r from-[#120b06]/42 via-[#120b06]/22 to-transparent p-4 sm:p-12">
      <div className="flex flex-col-reverse items-start justify-between gap-4 sm:flex-row sm:items-start">
        {/* Left Main Menu Panel: Title, Pitch, Difficulty, and Primary Start/Continue Actions */}
        <div className="ps1-title-panel w-full max-w-xl p-5 sm:mt-6 sm:p-8">
          <div className="border-b-2 ps1-title-divider pb-4">
            <h1 className="text-2xl font-bold tracking-wider text-white sm:text-4xl">
              {en ? 'NIGHT DELIVERIES' : 'ENTREGAS NOTURNAS'}
            </h1>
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
                      selected ? 'ps1-title-btn-selected' : 'ps1-title-btn'
                    } cursor-pointer px-2.5 py-2 text-sm font-bold text-white sm:px-3 sm:text-base`}
                  >
                    {selected ? '> ' : ''}
                    {profile.label}
                  </button>
                );
              })}
            </div>
            <div className="ps1-title-box mt-2 px-3 py-2 text-xs leading-snug text-white sm:mt-2.5 sm:text-base">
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
                  className="ps1-title-btn-selected cursor-pointer px-5 py-2.5 text-base font-bold tracking-wide sm:px-6 sm:py-3 sm:text-lg"
                >
                  &gt; {en ? `Continue (Day ${savedRunDay})` : `Continuar (Dia ${savedRunDay})`}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onStart();
                  }}
                  className="ps1-title-btn cursor-pointer px-4 py-2.5 text-sm font-bold tracking-wide sm:px-5 sm:py-3 sm:text-base"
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
                className="ps1-title-btn cursor-pointer px-5 py-2.5 text-base font-bold tracking-wide sm:px-6 sm:py-3 sm:text-lg"
              >
                &gt; {en ? 'Start Shift' : 'Iniciar Turno'}
              </button>
            )}
            {onOpenCoop && (
              <button
                type="button"
                data-coop-open="true"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenCoop();
                }}
                className={`ps1-title-btn cursor-pointer px-3.5 py-2.5 text-xs font-bold uppercase tracking-wide sm:px-4 sm:py-3 sm:text-sm ${
                  coopConnected ? 'text-[#5cf2df]' : 'text-white/90'
                }`}
              >
                {coopConnected
                  ? en
                    ? 'CO-OP (2/2)'
                    : 'CO-OP (2/2)'
                  : 'CO-OP ONLINE'}
              </button>
            )}
          </div>
        </div>

        {/* Top-Right Secondary Icon Controls: Login/Profile, Language, Settings */}
        <div
          ref={utilityRef}
          className="relative flex flex-col items-end self-end sm:mt-6 sm:self-start"
        >
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                handleProfileClick();
              }}
              aria-label={profileAriaLabel}
              aria-expanded={account ? accountMenuOpen : undefined}
              title={profileAriaLabel}
              className="ps1-title-icon-btn inline-flex h-11 w-11 cursor-pointer items-center justify-center"
            >
              <PixelProfileIcon size={20} connected={Boolean(account)} />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                handleLanguageToggle();
              }}
              aria-label={
                en ? 'Switch language (EN / PT)' : 'Alternar idioma (PT / EN)'
              }
              title={en ? 'Language: English (EN)' : 'Idioma: Português (PT)'}
              className="ps1-title-icon-btn inline-flex h-11 cursor-pointer items-center justify-center gap-1.5 px-3 text-xs font-bold text-white"
            >
              <PixelGlobeIcon size={18} />
              <span>{en ? 'EN' : 'PT'}</span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                setAccountMenuOpen(false);
                onOpenSettings();
              }}
              aria-label={en ? 'Settings' : 'Configurações'}
              title={en ? 'Settings' : 'Configurações'}
              className="ps1-title-icon-btn inline-flex h-11 w-11 cursor-pointer items-center justify-center"
            >
              <PixelGearIcon size={20} />
            </button>
          </div>

          {account && accountMenuOpen && (
            <div
              role="dialog"
              aria-label={en ? 'Connected account status' : 'Status da conta conectada'}
              className="ps1-title-panel mt-2.5 w-64 p-3.5"
            >
              <div className="ps1-title-divider border-b-2 pb-2 text-xs font-bold text-[#ffd966] sm:text-sm">
                {en ? 'Connected Account' : 'Conta Conectada'}
              </div>
              <div className="mt-2 truncate text-xs font-bold text-white sm:text-sm">
                {account.displayName}
              </div>
              <div className="mt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setAccountMenuOpen(false);
                  }}
                  className="ps1-title-btn cursor-pointer px-2.5 py-1 text-xs font-bold text-white"
                >
                  {en ? 'Close' : 'Fechar'}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setAccountMenuOpen(false);
                    onLogout();
                  }}
                  className="ps1-title-btn cursor-pointer px-2.5 py-1 text-xs font-bold text-[#ffd966]"
                >
                  {en ? 'Sign Out' : 'Sair'}
                </button>
              </div>
            </div>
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
