import React, { useEffect, useRef, useState } from 'react';
import { createEmptyCoopStatus, normalizeCoopRoomCode } from '../game/coopP2P';
import type { GameLanguage } from '../game/i18n';
import type { CoopStatusSnapshot } from '../game/types';

interface CoopModalProps {
  open: boolean;
  language: GameLanguage;
  status?: CoopStatusSnapshot;
  onCreateRoom: () => void;
  onJoinRoom: (code: string) => void;
  onLeaveRoom: () => void;
  onClose: () => void;
}

export const PixelCoopIcon: React.FC<{ size?: number; connected?: boolean }> = ({
  size = 18,
  connected = false,
}) => {
  const main = connected ? '#5cf2df' : '#ffffff';
  const accent = connected ? '#5cf2df' : '#ffd966';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className="block shrink-0 drop-shadow-[2px_2px_0px_#000000]"
      aria-hidden="true"
    >
      {/* Player 1 */}
      <rect x="3" y="3" width="3" height="3" fill={main} />
      <rect x="2" y="7" width="5" height="2" fill={main} />
      <rect x="1" y="9" width="7" height="4" fill={main} />
      {/* Player 2 */}
      <rect x="10" y="3" width="3" height="3" fill={accent} />
      <rect x="9" y="7" width="5" height="2" fill={accent} />
      <rect x="8" y="9" width="7" height="4" fill={accent} />
    </svg>
  );
};

export const CoopModal: React.FC<CoopModalProps> = ({
  open,
  language,
  status,
  onCreateRoom,
  onJoinRoom,
  onLeaveRoom,
  onClose,
}) => {
  const en = language === 'en';
  const coop = status ?? createEmptyCoopStatus();
  const [joinCode, setJoinCode] = useState('');
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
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

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  if (!open) return null;

  const isActive =
    coop.phase === 'hosting' ||
    coop.phase === 'connecting' ||
    coop.phase === 'connected' ||
    coop.phase === 'loading';
  const isBusy = coop.phase === 'loading' || coop.phase === 'connecting';

  const handleCopyCode = async () => {
    if (!coop.roomCode) return;
    try {
      await navigator.clipboard.writeText(coop.roomCode);
      setCopied(true);
    } catch {
      // Fallback selection copy without window.alert
      try {
        const input = document.createElement('input');
        input.value = coop.roomCode;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        input.remove();
        setCopied(true);
      } catch {
        setCopied(false);
      }
    }
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopied(false);
      copyTimerRef.current = null;
    }, 1800);
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = normalizeCoopRoomCode(joinCode);
    onJoinRoom(cleaned);
  };

  const statusText = (() => {
    if (coop.phase === 'loading') {
      return en ? 'Connecting P2P...' : 'Conectando P2P...';
    }
    if (coop.phase === 'hosting') {
      return en
        ? 'Waiting for Player 2 to join...'
        : 'Aguardando Jogador 2 entrar...';
    }
    if (coop.phase === 'connecting') {
      return en ? 'Joining room...' : 'Entrando na sala...';
    }
    if (coop.phase === 'connected') {
      return en
        ? 'Connected! (2/2 players)'
        : 'Conectado! (2/2 jogadores)';
    }
    if (coop.phase === 'error') {
      return coop.errorText ?? (en ? 'Connection error.' : 'Erro de conexão.');
    }
    return en
      ? 'Play together P2P (up to 2 players).'
      : 'Jogue junto via P2P (até 2 jogadores).';
  })();

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="coop-modal-heading"
        className="ps1-title-panel font-pixel w-full max-w-md p-5 sm:p-6"
      >
        <div className="ps1-title-divider flex items-center justify-between gap-3 border-b-2 pb-3">
          <div className="flex items-center gap-2.5">
            <PixelCoopIcon size={20} connected={coop.peerConnected} />
            <h2
              id="coop-modal-heading"
              className="text-lg font-bold uppercase tracking-wider text-white [text-shadow:2px_2px_0px_#000000] sm:text-xl"
            >
              {en ? 'Online Co-op' : 'Co-op Online'}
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

        <div
          className={`ps1-title-box mt-4 px-3 py-2 text-xs font-bold sm:text-sm ${
            coop.phase === 'connected'
              ? 'text-[#5cf2df]'
              : coop.phase === 'error'
              ? 'text-[#ff9c9c]'
              : coop.phase === 'hosting'
              ? 'text-[#ffd966]'
              : 'text-white'
          }`}
        >
          {statusText}
        </div>

        {coop.role === 'host' && coop.roomCode && (coop.phase === 'hosting' || coop.phase === 'connected' || coop.phase === 'loading') && (
          <div className="mt-4 flex flex-col gap-2">
            <div className="text-xs font-bold uppercase tracking-wide text-white/90">
              {en ? 'Room Code' : 'Código da Sala'}
            </div>
            <div className="flex items-center gap-2">
              <div
                data-coop-room-code="true"
                className="ps1-title-box flex-1 select-all px-3 py-2 text-center text-lg font-bold tracking-[0.22em] text-[#ffd966]"
              >
                {coop.roomCode}
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  void handleCopyCode();
                }}
                className="ps1-title-btn shrink-0 cursor-pointer px-3 py-2 text-xs font-bold uppercase text-white"
              >
                {copied ? (en ? 'Copied!' : 'Copiado!') : en ? 'Copy' : 'Copiar'}
              </button>
            </div>
          </div>
        )}

        <div className="mt-5 flex flex-col gap-3">
          {!isActive ? (
            <>
              <button
                type="button"
                data-coop-create="true"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onCreateRoom();
                }}
                className="ps1-title-btn-selected cursor-pointer px-4 py-2.5 text-sm font-bold uppercase tracking-wide text-white sm:text-base"
              >
                &gt; {en ? 'Create Room' : 'Criar Sala'}
              </button>

              <div className="ps1-title-divider border-t-2 pt-3">
                <form onSubmit={handleJoinSubmit} className="flex flex-col gap-2.5">
                  <label
                    htmlFor="coop-join-input"
                    className="text-xs font-bold uppercase tracking-wide text-white/90"
                  >
                    {en ? 'Join with Room Code' : 'Entrar com Código'}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="coop-join-input"
                      type="text"
                      value={joinCode}
                      maxLength={8}
                      autoComplete="off"
                      spellCheck={false}
                      placeholder={en ? 'EX: A7K9P2' : 'EX: A7K9P2'}
                      onChange={(e) => setJoinCode(normalizeCoopRoomCode(e.target.value))}
                      onKeyDown={(e) => e.stopPropagation()}
                      className="ps1-title-box min-w-0 flex-1 px-3 py-2 text-sm font-bold uppercase tracking-[0.16em] text-white placeholder:text-white/45 focus:outline-none focus:ring-2 focus:ring-[#ffd966]"
                    />
                    <button
                      type="submit"
                      data-coop-join="true"
                      disabled={normalizeCoopRoomCode(joinCode).length < 4}
                      className="ps1-title-btn shrink-0 cursor-pointer px-3.5 py-2 text-xs font-bold uppercase text-white disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
                    >
                      {en ? 'Join Room' : 'Entrar na Sala'}
                    </button>
                  </div>
                </form>
              </div>
            </>
          ) : (
            <button
              type="button"
              data-coop-leave="true"
              disabled={false}
              onClick={(e) => {
                e.currentTarget.blur();
                onLeaveRoom();
              }}
              className="ps1-title-btn cursor-pointer px-4 py-2.5 text-sm font-bold uppercase tracking-wide text-[#ff9c9c] sm:text-base"
            >
              {isBusy
                ? en
                  ? 'Cancel Connection'
                  : 'Cancelar Conexão'
                : en
                ? 'Leave Room'
                : 'Sair da Sala'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
