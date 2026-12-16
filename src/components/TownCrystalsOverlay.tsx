import React from 'react';
import { getTownName, type GameLanguage } from '../game/i18n';
import { TOWN_CRYSTAL_THEMES } from '../game/townCrystals';
import {
  clampTownReputation,
  getTownReputationPayoutMultiplier,
  getTownReputationStatus,
  TOWN_REPUTATION_INITIAL,
} from '../game/townReputation';
import type {
  ActiveControlMode,
  TownCrystalScreenBounds,
  TownId,
  TownReputationMap,
} from '../game/types';

interface TownCrystalsOverlayProps {
  crystalBounds: TownCrystalScreenBounds[];
  townReputation: TownReputationMap;
  lang: GameLanguage;
  controlMode: ActiveControlMode;
}

function splitTownNameTwoLines(name: string): [string, string] | [string] {
  const words = name.trim().split(/\s+/);
  if (words.length <= 1) return [name];
  if (words.length === 2) {
    // Keep 2 short words split nicely when combined length is wide for the upper rhombus band
    if (name.length > 13) return [words[0], words[1]];
    return [name];
  }
  // Balance character lengths across 2 lines
  let bestIdx = 1;
  let bestDiff = Infinity;
  for (let i = 1; i < words.length; i += 1) {
    const a = words.slice(0, i).join(' ');
    const b = words.slice(i).join(' ');
    const diff = Math.abs(a.length - b.length);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestIdx = i;
    }
  }
  return [words.slice(0, bestIdx).join(' '), words.slice(bestIdx).join(' ')];
}

const TownCrystalBackdropSvg: React.FC<{ townId: TownId }> = React.memo(({ townId }) => {
  if (townId === 'mushroom_skylight') {
    return (
      <svg
        viewBox="0 0 200 300"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-40"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="ms-glow" cx="50%" cy="24%" r="55%">
            <stop offset="0%" stopColor="#9cfce8" stopOpacity="0.65" />
            <stop offset="55%" stopColor="#26877e" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#081a20" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="200" height="300" fill="url(#ms-glow)" />
        {/* Light shaft from canopy skylight */}
        <polygon points="82,36 118,36 164,242 36,242" fill="#a8ffec" opacity="0.16" />
        {/* Side & center giant glowing mushrooms */}
        <g opacity="0.72">
          <path d="M56,192 Q58,216 52,240 L72,240 Q66,216 68,192 Z" fill="#6cc8b9" />
          <ellipse cx="62" cy="193" rx="26" ry="7" fill="#9fffe8" />
          <path d="M34,192 A28,16 0 0 1 90,192 Z" fill="#186866" />

          <path d="M132,198 Q134,218 128,242 L146,242 Q140,218 142,198 Z" fill="#6cc8b9" />
          <ellipse cx="137" cy="199" rx="23" ry="6" fill="#9fffe8" />
          <path d="M112,198 A25,14 0 0 1 162,198 Z" fill="#186866" />

          <path d="M90,174 Q94,210 86,250 L114,250 Q106,210 110,174 Z" fill="#7fd9ca" />
          <ellipse cx="100" cy="176" rx="36" ry="9" fill="#b4fff0" />
          <path d="M62,175 A38,22 0 0 1 138,175 Z" fill="#1f7a75" />
          <circle cx="86" cy="166" r="3.5" fill="#c2fff3" />
          <circle cx="106" cy="161" r="2.8" fill="#c2fff3" />
          <circle cx="118" cy="168" r="2.4" fill="#c2fff3" />
        </g>
        {/* Floating bioluminescent spores */}
        <g fill="#c0fff2" opacity="0.65">
          <circle cx="66" cy="96" r="2" />
          <circle cx="134" cy="108" r="1.8" />
          <circle cx="88" cy="78" r="1.6" />
          <circle cx="118" cy="134" r="1.5" />
        </g>
      </svg>
    );
  }

  if (townId === 'mirror_bridge') {
    return (
      <svg
        viewBox="0 0 200 300"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-40"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="mb-moon" cx="50%" cy="22%" r="48%">
            <stop offset="0%" stopColor="#d4eeff" stopOpacity="0.65" />
            <stop offset="55%" stopColor="#4f94dd" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#0b1629" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="200" height="300" fill="url(#mb-moon)" />
        <circle cx="100" cy="68" r="14" fill="#e2f4ff" opacity="0.6" />
        {/* Stone bridge deck & arched reflections */}
        <g opacity="0.72">
          <rect x="8" y="166" width="184" height="14" fill="#3a6ba3" />
          <rect x="44" y="180" width="14" height="58" fill="#1f406b" />
          <rect x="93" y="180" width="14" height="58" fill="#1f406b" />
          <rect x="142" y="180" width="14" height="58" fill="#1f406b" />
          <path d="M58,196 A17.5,16 0 0 1 93,196 Z" fill="#82c6ff" opacity="0.75" />
          <path d="M107,196 A17.5,16 0 0 1 142,196 Z" fill="#82c6ff" opacity="0.75" />
          {/* Bridge lanterns */}
          <rect x="68" y="152" width="2" height="14" fill="#d8eeff" />
          <circle cx="69" cy="150" r="3.4" fill="#ffe299" />
          <rect x="99" y="152" width="2" height="14" fill="#d8eeff" />
          <circle cx="100" cy="150" r="3.4" fill="#ffe299" />
          <rect x="130" y="152" width="2" height="14" fill="#d8eeff" />
          <circle cx="131" cy="150" r="3.4" fill="#ffe299" />
        </g>
        {/* Shimmering mirror water ripples */}
        <g stroke="#cde9ff" strokeWidth="1.4" opacity="0.55">
          <line x1="68" y1="208" x2="132" y2="208" />
          <line x1="74" y1="218" x2="126" y2="218" />
          <line x1="80" y1="228" x2="120" y2="228" />
          <line x1="86" y1="238" x2="114" y2="238" />
        </g>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 200 300"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-40"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="wr-amber" cx="50%" cy="56%" r="52%">
          <stop offset="0%" stopColor="#ffd17a" stopOpacity="0.58" />
          <stop offset="55%" stopColor="#b06b20" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#191108" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="200" height="300" fill="url(#wr-amber)" />
      {/* Ancient willow trunk & arched hollow root */}
      <g opacity="0.72">
        <path
          d="M84,78 Q88,160 56,242 L78,242 Q94,196 100,200 Q106,196 122,242 L144,242 Q112,160 116,78 Z"
          fill="#63401c"
        />
        <ellipse cx="100" cy="196" rx="11" ry="18" fill="#ffd98a" />
        {/* Weeping willow strands */}
        <g stroke="#d4b064" strokeWidth="1.8" fill="none" opacity="0.75">
          <path d="M84,68 Q62,126 56,192" />
          <path d="M92,64 Q76,122 72,188" />
          <path d="M108,64 Q124,122 128,188" />
          <path d="M116,68 Q138,126 144,192" />
        </g>
        {/* Hanging amber lanterns */}
        <circle cx="64" cy="132" r="4" fill="#ffe599" />
        <circle cx="136" cy="132" r="4" fill="#ffe599" />
        <circle cx="78" cy="100" r="3.4" fill="#ffe599" />
        <circle cx="122" cy="100" r="3.4" fill="#ffe599" />
      </g>
    </svg>
  );
});

export const TownCrystalsOverlay: React.FC<TownCrystalsOverlayProps> = ({
  crystalBounds,
  townReputation,
  lang,
  controlMode,
}) => {
  const en = lang === 'en';

  return (
    <div className="pointer-events-none fixed inset-0 z-30 overflow-hidden select-none">
      {crystalBounds.map((box) => {
        const theme = TOWN_CRYSTAL_THEMES[box.townId];
        const pts = clampTownReputation(
          townReputation[box.townId] ?? TOWN_REPUTATION_INITIAL
        );
        const status = getTownReputationStatus(pts, lang);
        const payoutPct = Math.round(getTownReputationPayoutMultiplier(pts) * 100);
        const nameLines = splitTownNameTwoLines(getTownName(box.townId, lang));

        const polygonCss = `polygon(${box.clipPolygon
          .map((p) => `${p.xPct}% ${p.yPct}%`)
          .join(', ')})`;

        return (
          <div
            key={box.townId}
            data-crystal-overlay={box.townId}
            className="pointer-events-none absolute overflow-hidden"
            style={{
              left: `${box.leftPct}%`,
              top: `${box.topPct}%`,
              width: `${box.widthPct}%`,
              height: `${box.heightPct}%`,
              clipPath: polygonCss,
              WebkitClipPath: polygonCss,
              opacity: box.opacity,
              containerType: 'size',
            }}
          >
            {/* Semi-transparent procedural vector town backdrop strictly clipped inside the crystal */}
            <TownCrystalBackdropSvg townId={box.townId} />

            {/* Subtle faceted readability scrim strictly inside the crystal */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background: `radial-gradient(ellipse 68% 58% at 50% 50%, rgba(6, 12, 22, 0.72) 0%, rgba(6, 12, 22, 0.44) 68%, rgba(6, 12, 22, 0.08) 100%)`,
              }}
            />

            {/* Crisp subtle diagonal crystal specular sheen strictly inside the clip */}
            <div
              className="pointer-events-none absolute inset-0 opacity-30"
              style={{
                background:
                  'linear-gradient(128deg, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0.12) 28%, rgba(255,255,255,0) 52%)',
              }}
            />

            {/* Crisp vector typography centered inside the widest diamond band (y: 20%..80%) */}
            <div className="relative z-10 flex h-full w-full flex-col items-center justify-center text-center">
              {/* Small luminous star ornament */}
              <div
                style={{
                  color: theme.accentCss,
                  fontSize: 'clamp(9px, 5.4cqw, 16px)',
                  lineHeight: 1,
                  marginBottom: '1.6cqh',
                  textShadow: '0 1px 4px rgba(0,0,0,0.9)',
                }}
                aria-hidden="true"
              >
                ✦
              </div>

              {/* Town Name: balanced 1-2 lines safely inside the upper-mid diamond width */}
              <div
                className="font-serif font-bold tracking-tight text-[#f8f4ea]"
                style={{
                  maxWidth: '64%',
                  fontSize: 'clamp(10px, 6.4cqw, 18px)',
                  lineHeight: 1.15,
                  textShadow: '0 2px 6px rgba(0,0,0,0.95), 0 0 2px rgba(0,0,0,0.95)',
                  marginBottom: '1.8cqh',
                }}
              >
                {nameLines.map((line, i) => (
                  <div key={i} className="whitespace-nowrap">
                    {line}
                  </div>
                ))}
              </div>

              {/* Reputation Score: bold centerpiece in the widest middle band */}
              <div
                className="font-sans font-extrabold tabular-nums tracking-tight"
                style={{
                  color: status.colorHex,
                  fontSize: 'clamp(22px, 18.5cqw, 46px)',
                  lineHeight: 0.96,
                  textShadow: '0 2px 8px rgba(0,0,0,0.95), 0 0 3px rgba(0,0,0,0.95)',
                }}
              >
                {pts}
              </div>
              <div
                className="font-sans font-bold tracking-wider text-[#eef0f5]/90"
                style={{
                  fontSize: 'clamp(8px, 4.4cqw, 12px)',
                  lineHeight: 1.2,
                  marginTop: '0.6cqh',
                  marginBottom: '1.8cqh',
                  textShadow: '0 1px 4px rgba(0,0,0,0.95)',
                }}
              >
                PTS / 100
              </div>

              {/* Compact diamond-safe reputation bar */}
              <div
                className="overflow-hidden rounded-xs border border-white/40 bg-black/75"
                style={{
                  width: '54%',
                  height: 'clamp(6px, 2.2cqh, 10px)',
                  marginBottom: '1.8cqh',
                }}
              >
                <div
                  className="h-full transition-[width] duration-300"
                  style={{
                    width: `${pts}%`,
                    backgroundColor: status.colorHex,
                  }}
                />
              </div>

              {/* Status Label */}
              <div
                className="font-sans font-extrabold uppercase tracking-wide"
                style={{
                  maxWidth: '56%',
                  color: status.colorHex,
                  fontSize: 'clamp(9px, 5.4cqw, 15px)',
                  lineHeight: 1.15,
                  textShadow: '0 2px 6px rgba(0,0,0,0.95)',
                }}
              >
                {status.label}
              </div>

              {/* Payout Percentage */}
              <div
                className="font-sans font-bold tracking-wide text-[#f4ede0]/95"
                style={{
                  maxWidth: '46%',
                  fontSize: 'clamp(8px, 4.6cqw, 13px)',
                  lineHeight: 1.2,
                  marginTop: '0.8cqh',
                  textShadow: '0 1px 5px rgba(0,0,0,0.95)',
                }}
              >
                {en ? `PAYS ${payoutPct}%` : `PAGA ${payoutPct}%`}
              </div>
            </div>
          </div>
        );
      })}

      {/* Bottom dismiss hint positioned cleanly below the levitating crystals */}
      <div className="pointer-events-none fixed inset-x-0 bottom-7 flex justify-center px-4">
        <div className="ps1-tutorial-frosted font-pixel border-2 border-white px-4 py-1.5 text-xs font-bold tracking-wide text-white shadow-[2px_2px_0px_#000000]">
          {en
            ? controlMode === 'touch'
              ? 'Tap anywhere to lower the Town Crystals'
              : '[E / Esc] Lower Town Crystals'
            : controlMode === 'touch'
            ? 'Toque na tela para guardar os Cristais das Cidades'
            : '[E / Esc] Guardar os Cristais das Cidades'}
        </div>
      </div>
    </div>
  );
};
