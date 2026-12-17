import React, { useEffect } from 'react';
import type { BlackCutsceneHudView } from '../game/narrativeCutscenes';

interface NarrativeCutsceneOverlayProps {
  cutscene: BlackCutsceneHudView | null | undefined;
  onAdvance: () => void;
}

export const NarrativeCutsceneOverlay: React.FC<NarrativeCutsceneOverlayProps> = React.memo(
  ({ cutscene, onAdvance }) => {
    const active = Boolean(cutscene?.active);

    useEffect(() => {
      if (!active) return;

      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.repeat) return;
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        e.preventDefault();
        e.stopPropagation();
        onAdvance();
      };

      window.addEventListener('keydown', handleKeyDown, true);
      return () => {
        window.removeEventListener('keydown', handleKeyDown, true);
      };
    }, [active, onAdvance]);

    if (!active || !cutscene) return null;

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-live="polite"
        data-testid="narrative-cutscene-overlay"
        onPointerDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onAdvance();
        }}
        className="fixed inset-0 z-[120] flex cursor-pointer select-none flex-col items-center justify-center bg-black px-6 text-center"
        style={{
          opacity: cutscene.backdropAlpha,
          backgroundColor: '#000000',
        }}
      >
        <div
          className="mt-8 flex max-w-2xl flex-col items-center justify-center gap-8"
          style={{ opacity: cutscene.textAlpha }}
        >
          <p className="font-pixel min-h-[4.5rem] whitespace-pre-wrap text-base leading-relaxed text-white sm:text-lg md:text-xl">
            {cutscene.visibleText}
          </p>

          <div className="min-h-[1.75rem]">
            {cutscene.showContinuePrompt && (
              <p className="font-pixel animate-pulse text-xs tracking-wider text-white/75 sm:text-sm">
                {cutscene.continuePromptText}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }
);
