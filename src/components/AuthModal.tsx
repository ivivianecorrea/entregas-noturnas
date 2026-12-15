import React, { useEffect, useRef, useState } from 'react';
import { firebaseEnabled } from '../firebase';
import {
  mapFirebaseAuthError,
  registerWithEmailAccount,
  signInWithEmailAccount,
  signInWithGoogleAccount,
  type AuthAccountSummary,
} from '../game/cloudSave';
import type { GameLanguage } from '../game/i18n';

interface AuthModalProps {
  open: boolean;
  language: GameLanguage;
  onClose: () => void;
  onAuthenticated: (account: AuthAccountSummary) => void;
  onPlayAsGuest: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  language,
  onClose,
  onAuthenticated,
  onPlayAsGuest,
}) => {
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const en = language === 'en';

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) {
      setErrorMsg((prev) => (prev !== null ? null : prev));
      setBusy((prev) => (prev ? false : prev));
    }
  }, [open]);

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseEnabled) {
      setErrorMsg(
        en
          ? 'Firebase is not configured. Use "Play as Guest" or fill in firebase-applet-config.json.'
          : 'Firebase não configurado. Use "Jogar como Convidado" ou preencha firebase-applet-config.json.'
      );
      return;
    }
    if (!email.trim() || !password) {
      setErrorMsg(en ? 'Enter your email and password.' : 'Preencha o e-mail e a palavra-passe.');
      return;
    }

    setBusy(true);
    setErrorMsg(null);
    try {
      const account =
        tab === 'login'
          ? await signInWithEmailAccount(email, password)
          : await registerWithEmailAccount(email, password, displayName);
      onAuthenticated(account);
      onClose();
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err, language));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (!firebaseEnabled) {
      setErrorMsg(
        en
          ? 'Firebase is not configured. Use "Play as Guest" or fill in firebase-applet-config.json.'
          : 'Firebase não configurado. Use "Jogar como Convidado" ou preencha firebase-applet-config.json.'
      );
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    try {
      const account = await signInWithGoogleAccount();
      onAuthenticated(account);
      onClose();
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err, language));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        className="ps1-title-panel font-pixel max-h-[94vh] w-full max-w-md overflow-y-auto p-6"
      >
        <div className="ps1-title-divider flex items-start justify-between gap-3 border-b-2 pb-3">
          <div>
            <h2
              id="auth-modal-title"
              className="text-xl font-bold uppercase tracking-wider text-white [text-shadow:2px_2px_0px_#000000] sm:text-2xl"
            >
              {en ? 'Courier Account' : 'Conta do Mensageiro'}
            </h2>
            <p className="mt-1 text-xs text-white/90 sm:text-sm">
              {en
                ? 'Save and sync your progress in the cloud.'
                : 'Guarde e sincronize o seu progresso na nuvem.'}
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="ps1-title-btn shrink-0 cursor-pointer px-3 py-1.5 text-sm font-bold text-white"
          >
            {en ? 'Close' : 'Fechar'}
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'login'}
            disabled={busy}
            onClick={() => {
              setTab('login');
              setErrorMsg(null);
            }}
            className={`${
              tab === 'login' ? 'ps1-title-btn-selected' : 'ps1-title-btn'
            } cursor-pointer px-3 py-2 text-sm font-bold text-white`}
          >
            {tab === 'login' ? '> ' : ''}
            {en ? 'Sign In' : 'Entrar'}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'register'}
            disabled={busy}
            onClick={() => {
              setTab('register');
              setErrorMsg(null);
            }}
            className={`${
              tab === 'register' ? 'ps1-title-btn-selected' : 'ps1-title-btn'
            } cursor-pointer px-3 py-2 text-sm font-bold text-white`}
          >
            {tab === 'register' ? '> ' : ''}
            {en ? 'Register' : 'Registar'}
          </button>
        </div>

        {!firebaseEnabled && (
          <div className="ps1-title-box mt-3 px-3 py-2 text-xs leading-snug text-[#ffe885]">
            {en ? (
              <>
                Local mode active: fill in the keys in <code>firebase-applet-config.json</code> or{' '}
                <code>.env</code> to enable cloud accounts.
              </>
            ) : (
              <>
                Modo local ativo: preencha as chaves em <code>firebase-applet-config.json</code> ou{' '}
                <code>.env</code> para ativar contas na nuvem.
              </>
            )}
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="ps1-title-box mt-3 border-[#f87171] px-3 py-2 text-xs font-bold leading-snug text-[#fecaca] sm:text-sm"
          >
            &gt; {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3">
          {tab === 'register' && (
            <label className="flex flex-col gap-1 text-xs font-bold text-white sm:text-sm">
              <span>{en ? 'Courier Name' : 'Nome do Mensageiro'}</span>
              <input
                type="text"
                maxLength={64}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={en ? 'e.g. Livia' : 'Ex.: Lívia'}
                disabled={busy}
                className="border-2 border-white/75 bg-black/55 px-3 py-2 text-sm text-white placeholder:text-white/40 focus:border-white focus:outline-none"
              />
            </label>
          )}

          <label className="flex flex-col gap-1 text-xs font-bold text-white sm:text-sm">
            <span>{en ? 'Email' : 'E-mail'}</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={en ? 'courier@example.com' : 'mensageiro@exemplo.com'}
              disabled={busy}
              className="border-2 border-white/75 bg-black/55 px-3 py-2 text-sm text-white placeholder:text-white/40 focus:border-white focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1 text-xs font-bold text-white sm:text-sm">
            <span>{en ? 'Password' : 'Palavra-passe'}</span>
            <input
              type="password"
              required
              minLength={6}
              autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={en ? 'Minimum 6 characters' : 'Mínimo 6 caracteres'}
              disabled={busy}
              className="border-2 border-white/75 bg-black/55 px-3 py-2 text-sm text-white placeholder:text-white/40 focus:border-white focus:outline-none"
            />
          </label>

          <button
            type="submit"
            disabled={busy || !firebaseEnabled}
            className="ps1-title-btn-selected mt-1 cursor-pointer px-4 py-2.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50 sm:text-base"
          >
            {busy
              ? en
                ? 'Processing...'
                : 'A processar...'
              : tab === 'login'
              ? en
                ? '> Sign In with Email'
                : '> Entrar com E-mail'
              : en
              ? '> Create Account'
              : '> Criar Conta'}
          </button>
        </form>

        <div className="ps1-title-divider mt-4 flex flex-col gap-2.5 border-t-2 pt-4">
          <button
            type="button"
            disabled={busy || !firebaseEnabled}
            onClick={handleGoogleSignIn}
            className="ps1-title-btn cursor-pointer px-4 py-2.5 text-sm font-bold text-[#ffd966] disabled:cursor-not-allowed disabled:opacity-50 sm:text-base"
          >
            {en ? 'Sign In with Google' : 'Entrar com Google'}
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => {
              onPlayAsGuest();
              onClose();
            }}
            className="ps1-title-btn cursor-pointer px-4 py-2 text-xs font-bold text-white/90 sm:text-sm"
          >
            {en ? 'Continue as Guest (Local)' : 'Continuar como Convidado (Local)'}
          </button>
        </div>
      </div>
    </div>
  );
};
