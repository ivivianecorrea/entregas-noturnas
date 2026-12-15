import React, { useEffect, useRef } from 'react';
import {
  getConfirmActionCopy,
  type ConfirmDialogAction,
  type GameLanguage,
} from '../game/i18n';

export type { ConfirmDialogAction };

interface ConfirmActionModalProps {
  action: ConfirmDialogAction | null;
  language: GameLanguage;
  day?: number | null;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmActionModal: React.FC<ConfirmActionModalProps> = ({
  action,
  language,
  day,
  onConfirm,
  onCancel,
}) => {
  const cancelBtnRef = useRef<HTMLButtonElement | null>(null);
  const onCancelRef = useRef(onCancel);
  onCancelRef.current = onCancel;

  useEffect(() => {
    if (!action) return;
    cancelBtnRef.current?.focus();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onCancelRef.current();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [action]);

  if (!action) return null;

  const copy = getConfirmActionCopy(action, language, day);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/58 p-4 backdrop-blur-[3px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onCancel();
        }
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-action-title"
        aria-describedby="confirm-action-message"
        className="ps1-title-panel font-pixel w-full max-w-md p-6 sm:p-7"
      >
        <div className="ps1-title-divider border-b-2 pb-3">
          <h2
            id="confirm-action-title"
            className="text-xl font-bold uppercase tracking-wider text-white [text-shadow:2px_2px_0px_#000000] sm:text-2xl"
          >
            {copy.title}
          </h2>
        </div>

        <p
          id="confirm-action-message"
          className="mt-4 text-sm leading-relaxed text-white sm:text-base"
        >
          {copy.message}
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            ref={cancelBtnRef}
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onCancel();
            }}
            className="ps1-title-btn-selected cursor-pointer px-4 py-2.5 text-sm font-bold text-white [text-shadow:2px_2px_0px_#000000] sm:text-base"
          >
            {copy.cancelLabel}
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onConfirm();
            }}
            className="ps1-title-btn cursor-pointer px-4 py-2.5 text-sm font-bold text-[#ffd966] [text-shadow:2px_2px_0px_#000000] sm:text-base"
          >
            {copy.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
