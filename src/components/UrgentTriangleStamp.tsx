import React from 'react';
import type { GameLanguage } from '../game/i18n';

interface UrgentTriangleStampProps {
  lang: GameLanguage;
  size?: 'sm' | 'md';
  className?: string;
}

/**
 * Carimbo de tinta vermelha em formato de triângulo para pedidos urgentes.
 * Deve ser posicionado em área livre do pergaminho sem sobrepor textos.
 */
export const UrgentTriangleStamp: React.FC<UrgentTriangleStampProps> = ({
  lang,
  size = 'md',
  className = '',
}) => {
  const en = lang === 'en';
  const dim = size === 'sm' ? 'h-10 w-11' : 'h-14 w-16';
  return (
    <div
      aria-label={en ? 'Urgent delivery stamp' : 'Carimbo de entrega urgente'}
      className={`pointer-events-none select-none ${className}`}
      style={{ transform: 'rotate(-7deg)' }}
    >
      <svg
        viewBox="0 0 88 78"
        className={`${dim} overflow-visible mix-blend-multiply opacity-85`}
        aria-hidden="true"
      >
        {/* Borda externa com textura leve de carimbo de tinta vermelha */}
        <polygon
          points="44,5 83,72 5,72"
          fill="rgba(168, 28, 24, 0.08)"
          stroke="#9e1b18"
          strokeWidth="4.2"
          strokeLinejoin="round"
          strokeDasharray="18 1.5 26 1 20 1.2"
        />
        {/* Triângulo interno fino */}
        <polygon
          points="44,13 75,67 13,67"
          fill="none"
          stroke="#b0221d"
          strokeWidth="1.6"
          strokeLinejoin="round"
          opacity="0.82"
        />
        {/* Sinal de exclamação em tinta vermelha */}
        <rect x="41.2" y="25" width="5.6" height="22" rx="1.4" fill="#9e1b18" />
        <circle cx="44" cy="54.5" r="3.4" fill="#9e1b18" />
        {/* Pequena marcação de carimbo na base interna */}
        <text
          x="44"
          y="64.5"
          textAnchor="middle"
          fill="#8f1815"
          fontSize="7.4"
          fontWeight="bold"
          fontFamily="monospace"
          letterSpacing="0.8"
        >
          {en ? 'URGENT' : 'URGENTE'}
        </text>
      </svg>
    </div>
  );
};
