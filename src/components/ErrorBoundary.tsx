import React from 'react';
import { loadStoredLanguage } from '../game/i18n';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const en = loadStoredLanguage() === 'en';
    return {
      hasError: true,
      message:
        error instanceof Error
          ? error.message
          : en
          ? 'Unexpected application error.'
          : 'Erro inesperado na aplicação.',
    };
  }

  componentDidCatch(error: unknown) {
    console.error('ErrorBoundary caught error:', error);
  }

  render() {
    if (this.state.hasError) {
      const en = loadStoredLanguage() === 'en';
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0c0a0d] p-4">
          <div className="ps1-title-panel font-pixel max-w-md p-6 text-center text-white">
            <h2 className="text-xl font-bold uppercase text-[#ffd966]">
              {en ? 'Something went wrong' : 'Algo correu mal'}
            </h2>
            <p className="mt-2 break-words text-xs leading-relaxed text-white/90">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="ps1-title-btn-selected mt-4 cursor-pointer px-4 py-2 text-sm font-bold text-white"
            >
              &gt; {en ? 'Reload Game' : 'Recarregar Jogo'}
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
