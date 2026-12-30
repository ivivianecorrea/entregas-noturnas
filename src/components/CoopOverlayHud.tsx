import React, { useEffect, useRef } from 'react';
import type { GameLanguage } from '../game/i18n';
import type { CoopChatBubbleSnapshot, CoopStatusSnapshot } from '../game/types';

interface CoopOverlayHudProps {
  coop?: CoopStatusSnapshot;
  language: GameLanguage;
  onSendChat: (text: string) => void;
  onCloseChat: () => void;
  onToggleRadioMute: () => void;
  onTriggerPing: () => void;
}

const BubbleNode: React.FC<{ bubble: CoopChatBubbleSnapshot }> = ({ bubble }) => {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.left = `${bubble.screenX.toFixed(2)}%`;
    el.style.top = `${bubble.screenY.toFixed(2)}%`;
    el.style.opacity = `${Math.max(0, Math.min(1, bubble.opacity)).toFixed(3)}`;
  }, [bubble.screenX, bubble.screenY, bubble.opacity]);

  return (
    <div
      ref={ref}
      data-coop-chat-bubble={bubble.sender}
      className="pointer-events-none fixed z-20 max-w-[15rem] -translate-x-1/2 -translate-y-full select-none"
    >
      <div className="font-pixel relative border-2 border-[#18141c] bg-[#f7f2e7]/95 px-2.5 py-1 text-center text-[11px] font-bold leading-snug text-[#18141c] shadow-[2px_2px_0px_#000000] break-words">
        {bubble.text}
        <span
          aria-hidden="true"
          className="absolute -bottom-[6px] left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 border-b-2 border-r-2 border-[#18141c] bg-[#f7f2e7]"
        />
      </div>
    </div>
  );
};

export const CoopOverlayHud: React.FC<CoopOverlayHudProps> = ({
  coop,
  language,
  onSendChat,
  onCloseChat,
  onToggleRadioMute,
  onTriggerPing,
}) => {
  const markerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const marker = coop?.partnerMarker ?? null;
  const chatOpen = Boolean(coop?.chatOpen);
  const bubbles = coop?.chatBubbles ?? [];
  const history = coop?.chatHistory ?? [];
  const radioOwned = Boolean(coop?.radioOwned);
  const radioMuted = Boolean(coop?.radioMuted);
  const signalState = coop?.radioSignalState ?? 'strong';
  const isConnected = Boolean(coop?.peerConnected);
  const en = language === 'en';

  useEffect(() => {
    const el = markerRef.current;
    if (!el || !marker || !marker.visible) return;
    el.style.left = `${marker.screenX.toFixed(2)}%`;
    el.style.top = `${marker.screenY.toFixed(2)}%`;
  }, [marker?.visible, marker?.screenX, marker?.screenY]);

  useEffect(() => {
    if (!chatOpen) return;
    const id = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 0);
    return () => window.clearTimeout(id);
  }, [chatOpen]);

  if (!isConnected && !radioOwned && !chatOpen) {
    return null;
  }

  const signalLabel =
    signalState === 'strong'
      ? en
        ? 'STRONG'
        : 'FORTE'
      : signalState === 'weak'
      ? en
        ? 'WEAK'
        : 'FRACO'
      : en
      ? 'NO SIGNAL'
      : 'SEM SINAL';

  const signalDotClass =
    signalState === 'strong'
      ? 'bg-[#48d17a]'
      : signalState === 'weak'
      ? 'bg-[#f5b942]'
      : 'bg-[#e34b4b]';

  const signalTextClass =
    signalState === 'strong'
      ? 'text-[#7af0a5]'
      : signalState === 'weak'
      ? 'text-[#ffd966]'
      : 'text-[#ff8585]';

  return (
    <>
      {/* Discreet Partner Fog Indicator */}
      {isConnected && marker && marker.visible && (
        <div
          ref={markerRef}
          data-coop-partner-marker="true"
          className="pointer-events-none fixed z-10 -translate-x-1/2 -translate-y-1/2 select-none"
        >
          <div
            className={`font-pixel flex flex-col items-center gap-0.5 transition-transform ${
              marker.pingActive ? 'scale-110' : 'scale-100'
            }`}
          >
            <span
              className={`inline-block h-3 w-3 rotate-45 border-2 border-[#0e0b12] shadow-[1px_1px_0px_#000000] ${
                marker.pingActive
                  ? 'animate-pulse bg-[#ffbf3f]'
                  : marker.offScreen
                  ? 'bg-[#d8e9ff]/90'
                  : 'bg-[#a6f0c6]/90'
              }`}
            />
            <span
              className={`border border-[#0e0b12] bg-black/75 px-1 py-[1px] text-[10px] font-bold leading-none shadow-[1px_1px_0px_#000000] ${
                marker.pingActive ? 'text-[#ffd966]' : 'text-white/95'
              }`}
            >
              {marker.distanceMeters}m
            </span>
          </div>
        </div>
      )}

      {/* Overhead Speech Bubbles */}
      {bubbles.map((bubble) => (
        <BubbleNode key={bubble.id} bubble={bubble} />
      ))}

      {/* Compact Radio Status Badge (visible only while carrying the cabin walkie-talkie) */}
      {radioOwned && (
        <div
          data-coop-radio-badge="true"
          className="pointer-events-auto font-pixel fixed bottom-20 left-3 z-20 flex select-none items-center gap-2 border-2 border-[#18141c] bg-[#1c1a24]/92 px-2.5 py-1.5 text-[10px] font-bold text-white shadow-[2px_2px_0px_#000000] sm:bottom-24 sm:left-4 sm:text-[11px]"
        >
          <span className={`h-2.5 w-2.5 border border-black ${signalDotClass}`} />
          <span className={signalTextClass}>
            {en ? 'RADIO' : 'RÁDIO'}: {signalLabel}
          </span>
          <button
            type="button"
            onClick={onToggleRadioMute}
            className={`cursor-pointer border px-1.5 py-0.5 text-[10px] uppercase leading-none ${
              radioMuted
                ? 'border-[#ff8585]/80 bg-[#522026] text-[#ffb0b0]'
                : 'border-[#7af0a5]/80 bg-[#1d422c] text-[#b8ffd2]'
            }`}
          >
            [U] {radioMuted ? (en ? 'MIC OFF' : 'MUDO') : en ? 'MIC ON' : 'VOZ'}
          </button>
          {isConnected && (
            <button
              type="button"
              onClick={onTriggerPing}
              className="cursor-pointer border border-[#ffd966]/70 bg-[#3a2f18] px-1.5 py-0.5 text-[10px] uppercase leading-none text-[#ffd966] hover:bg-[#4e3e1e]"
            >
              [N] {en ? 'PING' : 'SINAL'}
            </button>
          )}
        </div>
      )}

      {/* Subtle Mini Chat Log + Chat Input Bar */}
      {(history.length > 0 || chatOpen) && (
        <div className="pointer-events-none fixed bottom-24 left-3 z-20 flex max-w-[18rem] flex-col gap-1 sm:bottom-32 sm:left-4">
          {history.map((entry) => (
            <div
              key={entry.id}
              data-coop-chat-log-entry={entry.sender}
              className={`font-pixel border border-[#18141c] bg-black/70 px-2 py-0.5 text-[10px] font-bold shadow-[1px_1px_0px_#000000] break-words ${
                entry.opacity < 0.45 ? 'opacity-45' : entry.opacity < 0.75 ? 'opacity-75' : 'opacity-100'
              }`}
            >
              <span className={entry.sender === 'self' ? 'text-[#a6f0c6]' : 'text-[#ffd966]'}>
                {entry.sender === 'self'
                  ? en
                    ? 'You'
                    : 'Você'
                  : en
                  ? 'Partner'
                  : 'Parceiro'}
                :
              </span>{' '}
              <span className="text-white">{entry.text}</span>
            </div>
          ))}

          {chatOpen && (
            <form
              data-coop-chat-form="true"
              className="pointer-events-auto mt-1 flex items-center gap-1 border-2 border-white bg-black/90 p-1 shadow-[2px_2px_0px_#000000]"
              onSubmit={(e) => {
                e.preventDefault();
                const value = inputRef.current?.value ?? '';
                if (value.trim().length > 0) {
                  onSendChat(value);
                } else {
                  onCloseChat();
                }
                if (inputRef.current) {
                  inputRef.current.value = '';
                }
              }}
            >
              <input
                ref={inputRef}
                type="text"
                maxLength={96}
                placeholder={en ? 'Say something...' : 'Digite uma mensagem...'}
                aria-label={en ? 'Co-op chat message' : 'Mensagem no chat co-op'}
                onKeyDown={(e) => {
                  e.stopPropagation();
                  if (e.key === 'Escape') {
                    e.preventDefault();
                    onCloseChat();
                  }
                }}
                className="font-pixel w-48 bg-transparent px-1.5 py-0.5 text-[11px] font-bold text-white placeholder:text-white/50 focus:outline-none sm:w-56"
              />
              <button
                type="submit"
                className="font-pixel cursor-pointer border border-white/80 bg-white/15 px-2 py-0.5 text-[10px] font-bold uppercase text-white hover:bg-white hover:text-black"
              >
                {en ? 'SEND' : 'OK'}
              </button>
            </form>
          )}
        </div>
      )}
    </>
  );
};
