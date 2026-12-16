import React, { useEffect, useRef, useState } from 'react';
import {
  BADGE_DEFINITIONS,
  type AchievementAccountState,
  type BadgeCategory,
} from '../game/achievements';
import type { AuthAccountSummary } from '../game/cloudSave';
import {
  getBadgeCopy,
  localizeBadgeProgressLabel,
  type GameLanguage,
} from '../game/i18n';
import { PixelBadgeIcon, PixelTrophyIcon } from './PixelBadgeIcon';

interface AchievementsModalProps {
  open: boolean;
  language: GameLanguage;
  achievements: AchievementAccountState;
  account: AuthAccountSummary | null;
  onClose: () => void;
}

type CategoryFilter = 'all' | BadgeCategory;

export const AchievementsModal: React.FC<AchievementsModalProps> = ({
  open,
  language,
  achievements,
  account,
  onClose,
}) => {
  const [filter, setFilter] = useState<CategoryFilter>('all');
  const en = language === 'en';

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (!open) return null;

  const unlockedSet = new Set(achievements.unlockedIds);
  const totalCount = BADGE_DEFINITIONS.length;
  const unlockedCount = unlockedSet.size;
  const visibleBadges =
    filter === 'all'
      ? BADGE_DEFINITIONS
      : BADGE_DEFINITIONS.filter((b) => b.category === filter);

  const explorationCount = BADGE_DEFINITIONS.filter(
    (b) => b.category === 'exploracao' && unlockedSet.has(b.id)
  ).length;
  const alchemyCount = BADGE_DEFINITIONS.filter(
    (b) => b.category === 'alquimia' && unlockedSet.has(b.id)
  ).length;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="achievements-modal-title"
        className="ps1-title-panel font-pixel flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden p-5 sm:p-6"
      >
        <div className="ps1-title-divider flex items-start justify-between gap-3 border-b-2 pb-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <PixelTrophyIcon size={22} gold={unlockedCount > 0} />
              <h2
                id="achievements-modal-title"
                className="text-xl font-bold uppercase tracking-wider text-white [text-shadow:2px_2px_0px_#000000] sm:text-2xl"
              >
                {en ? 'Achievements' : 'Conquistas'}
              </h2>
            </div>
            <p className="mt-1 text-xs text-white/90 sm:text-sm">
              {unlockedCount}/{totalCount} {en ? 'unlocked' : 'desbloqueadas'} ·{' '}
              {account
                ? en
                  ? `Synced to account (${account.displayName})`
                  : `Sincronizado na conta (${account.displayName})`
                : en
                ? 'Local progress (Guest Mode)'
                : 'Progresso local (Modo Convidado)'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="ps1-title-btn shrink-0 cursor-pointer whitespace-nowrap px-3 py-1 text-xs font-bold text-white"
          >
            {en ? 'Close' : 'Fechar'}
          </button>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`${
              filter === 'all' ? 'ps1-title-btn-selected' : 'ps1-title-btn'
            } cursor-pointer whitespace-nowrap px-2 py-2 text-xs font-bold sm:text-sm`}
          >
            {en ? 'All' : 'Todos'} ({unlockedCount}/{totalCount})
          </button>
          <button
            type="button"
            onClick={() => setFilter('exploracao')}
            className={`${
              filter === 'exploracao' ? 'ps1-title-btn-selected' : 'ps1-title-btn'
            } cursor-pointer whitespace-nowrap px-2 py-2 text-xs font-bold sm:text-sm`}
          >
            {en ? 'Exploration' : 'Exploração'} ({explorationCount}/6)
          </button>
          <button
            type="button"
            onClick={() => setFilter('alquimia')}
            className={`${
              filter === 'alquimia' ? 'ps1-title-btn-selected' : 'ps1-title-btn'
            } cursor-pointer whitespace-nowrap px-2 py-2 text-xs font-bold sm:text-sm`}
          >
            {en ? 'Alchemy' : 'Alquimia'} ({alchemyCount}/6)
          </button>
        </div>

        <div className="mt-4 flex-1 overflow-y-auto pr-1">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {visibleBadges.map((badge) => {
              const unlocked = unlockedSet.has(badge.id);
              const categoryLabel =
                badge.category === 'exploracao'
                  ? en
                    ? 'Exploration'
                    : 'Exploração'
                  : en
                  ? 'Alchemy'
                  : 'Alquimia';
              const copy = getBadgeCopy(badge.id, language, badge);
              const rawStatus = badge.progressLabel(achievements.stats, unlocked);
              const statusText = localizeBadgeProgressLabel(rawStatus, language);

              return (
                <div
                  key={badge.id}
                  className={`ps1-title-box flex items-start gap-3 p-3.5 ${
                    unlocked ? '!border-[#ffd966]' : 'opacity-85'
                  }`}
                >
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center border-2 ${
                      unlocked
                        ? 'border-[#ffd966] bg-black/55'
                        : 'border-white/45 bg-black/45'
                    }`}
                  >
                    <PixelBadgeIcon id={badge.id} unlocked={unlocked} size={34} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div
                      className={`text-sm font-bold leading-snug ${
                        unlocked ? 'text-[#ffd966]' : 'text-white/80'
                      }`}
                    >
                      {copy.title}
                    </div>
                    <div className="mt-0.5 text-xs font-bold text-white/85">
                      {categoryLabel} · {unlocked ? (en ? 'Unlocked' : 'Desbloqueado') : statusText}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-white/90">
                      {copy.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="ps1-title-divider mt-4 border-t-2 pt-3 text-center text-xs text-white/85">
          {account
            ? en
              ? 'Your achievements stay saved to your account even when starting a New Shift.'
              : 'As suas conquistas ficam guardadas na conta e mantêm-se ao iniciar um Novo Turno.'
            : en
            ? 'Sign in or create an account to save your achievements to the cloud.'
            : 'Entre ou registe uma conta para guardar as suas conquistas na nuvem.'}
        </div>
      </div>
    </div>
  );
};
