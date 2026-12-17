import React, { useEffect, useMemo, useRef } from 'react';
import {
  isSpeakableCutsceneToken,
  type BlackCutsceneCharToken,
  type BlackCutsceneHudView,
} from '../game/narrativeCutscenes';

interface NarrativeCutsceneOverlayProps {
  cutscene: BlackCutsceneHudView | null | undefined;
  onAdvance: () => void;
  onRevealLetter?: (char: string, charIndex: number) => void;
  onStopTypewriterAudio?: () => void;
}

export const NarrativeCutsceneOverlay: React.FC<NarrativeCutsceneOverlayProps> = React.memo(
  ({ cutscene, onAdvance, onRevealLetter, onStopTypewriterAudio }) => {
    const active = Boolean(cutscene?.active);
    const lastSoundedRef = useRef<{ sessionKey: string; count: number }>({
      sessionKey: '',
      count: 0,
    });
    const onRevealLetterRef = useRef(onRevealLetter);
    onRevealLetterRef.current = onRevealLetter;
    const onStopAudioRef = useRef(onStopTypewriterAudio);
    onStopAudioRef.current = onStopTypewriterAudio;

    useEffect(() => {
      if (!active) {
        lastSoundedRef.current = { sessionKey: '', count: 0 };
        return;
      }

      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.repeat) return;
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        e.preventDefault();
        e.stopPropagation();
        onStopAudioRef.current?.();
        onAdvance();
      };

      window.addEventListener('keydown', handleKeyDown, true);
      return () => {
        window.removeEventListener('keydown', handleKeyDown, true);
      };
    }, [active, onAdvance]);

    // Trigger 1 audio tick at the exact DOM-commit frame where a new speakable letter begins emerging
    useEffect(() => {
      if (!active || !cutscene || cutscene.phase !== 'revealing') {
        if (cutscene?.phase !== 'revealing') {
          lastSoundedRef.current = { sessionKey: '', count: 0 };
        }
        return;
      }

      const sessionKey = `${cutscene.cutsceneId ?? ''}:${cutscene.slideIndex}`;
      if (lastSoundedRef.current.sessionKey !== sessionKey) {
        lastSoundedRef.current = { sessionKey, count: 0 };
      }

      const prevCount = lastSoundedRef.current.count;
      const nextCount = cutscene.revealedCharCount;
      if (nextCount <= prevCount) return;

      lastSoundedRef.current.count = nextCount;
      for (let i = nextCount - 1; i >= prevCount; i--) {
        const ch = cutscene.charTokens[i]?.char;
        if (ch && isSpeakableCutsceneToken(ch)) {
          onRevealLetterRef.current?.(ch, i);
          break;
        }
      }
    }, [
      active,
      cutscene?.phase,
      cutscene?.cutsceneId,
      cutscene?.slideIndex,
      cutscene?.revealedCharCount,
      cutscene?.charTokens,
    ]);

    const charModeWords = useMemo(() => {
      if (!cutscene || cutscene.revealTokens || !cutscene.charTokens.length) {
        return null;
      }
      const words: Array<{ key: number; chars: BlackCutsceneCharToken[]; spaceAfter: boolean }> = [];
      let current: BlackCutsceneCharToken[] = [];
      for (let i = 0; i < cutscene.charTokens.length; i++) {
        const tok = cutscene.charTokens[i];
        if (/\s/.test(tok.char)) {
          if (current.length > 0) {
            words.push({ key: i, chars: current, spaceAfter: true });
            current = [];
          }
        } else {
          current.push(tok);
        }
      }
      if (current.length > 0) {
        words.push({ key: cutscene.charTokens.length, chars: current, spaceAfter: false });
      }
      return words;
    }, [cutscene]);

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
          onStopAudioRef.current?.();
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
            {cutscene.revealTokens
              ? cutscene.revealTokens.map((tok, idx) => (
                  <React.Fragment key={idx}>
                    {idx > 0 ? ' ' : null}
                    <span className="inline-block">
                      {tok.chars.map((ch, cIdx) => (
                        <span
                          key={cIdx}
                          className="inline-block will-change-[opacity,transform]"
                          style={{
                            opacity: ch.alpha,
                            transform: `translateY(${((1 - ch.alpha) * 2.4).toFixed(2)}px)`,
                          }}
                        >
                          {ch.char}
                        </span>
                      ))}
                    </span>
                  </React.Fragment>
                ))
              : charModeWords
              ? charModeWords.map((word, wIdx) => (
                  <React.Fragment key={word.key}>
                    {wIdx > 0 ? ' ' : null}
                    <span className="inline-block">
                      {word.chars.map((ch, cIdx) => (
                        <span
                          key={cIdx}
                          className="inline-block will-change-[opacity,transform]"
                          style={{
                            opacity: ch.alpha,
                            transform: `translateY(${((1 - ch.alpha) * 2.0).toFixed(2)}px)`,
                          }}
                        >
                          {ch.char}
                        </span>
                      ))}
                    </span>
                  </React.Fragment>
                ))
              : cutscene.visibleText}
          </p>

          <div className="min-h-[1.75rem]">
            {cutscene.showContinuePrompt && (
              <p
                className={`font-pixel text-xs tracking-wider text-white/75 transition-opacity duration-500 sm:text-sm ${
                  cutscene.continuePromptAlpha >= 0.95 ? 'animate-pulse' : ''
                }`}
                style={{ opacity: cutscene.continuePromptAlpha }}
              >
                {cutscene.continuePromptText}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }
);
