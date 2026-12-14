import { useEffect, useMemo, useRef } from 'react';
import {
  getStalkerJumpscarePhrases,
  getStalkerPrimaryPhrase,
  type GameLanguage,
} from '../game/i18n';

interface LegacyJumpscareState {
  active: boolean;
  seed: number;
  elapsed: number;
}

interface StalkerJumpscareOverlayProps {
  jumpscare: LegacyJumpscareState;
  language?: GameLanguage;
}

interface TextStamp {
  id: number;
  baseX: number;
  baseY: number;
  fontSize: number;
  baseRot: number;
  spawnTime: number;
  freqX: number;
  freqY: number;
  phase: number;
  amp: number;
  color: string;
  label: string;
}

function createPrng(seed: number): () => number {
  let s = (seed ^ 0x9e3779b9) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function buildTextFlood(seed: number, lang: GameLanguage): TextStamp[] {
  const rng = createPrng(seed);
  const stamps: TextStamp[] = [];
  const colors = ['#ff1a24', '#ff2d38', '#d90f1c', '#ff474f', '#c90b16'];
  const primary = getStalkerPrimaryPhrase(lang);
  const variants = getStalkerJumpscarePhrases(lang);

  // Primary focal line immediately visible beside/below the staring face
  stamps.push({
    id: 0,
    baseX: 500,
    baseY: 508,
    fontSize: 42,
    baseRot: -1.5,
    spawnTime: 0,
    freqX: 43,
    freqY: 57,
    phase: 0.4,
    amp: 11,
    color: '#ff1f2d',
    label: primary,
  });

  // Flanking focal whispers near face right away
  stamps.push(
    {
      id: 1,
      baseX: 205,
      baseY: 280,
      fontSize: 30,
      baseRot: -8,
      spawnTime: 0.14,
      freqX: 39,
      freqY: 51,
      phase: 1.9,
      amp: 9,
      color: '#ff2b36',
      label: primary,
    },
    {
      id: 2,
      baseX: 795,
      baseY: 295,
      fontSize: 30,
      baseRot: 7,
      spawnTime: 0.22,
      freqX: 47,
      freqY: 41,
      phase: 3.1,
      amp: 9,
      color: '#e81522',
      label: primary,
    }
  );

  // Full-viewport progressive swarm (48 more stamps covering edges, corners, and center)
  for (let i = 3; i < 54; i++) {
    const tNorm = (i - 3) / 51;
    // Stratified grid jitter so entire viewport gets covered without giant blind spots
    const col = (i - 3) % 7;
    const row = Math.floor((i - 3) / 7) % 7;
    const baseX = Math.max(85, Math.min(915, (col + 0.15 + rng() * 0.7) * (1000 / 7)));
    const baseY = Math.max(38, Math.min(575, (row + 0.2 + rng() * 0.65) * (600 / 7)));
    stamps.push({
      id: i,
      baseX,
      baseY,
      fontSize: Math.round(18 + rng() * 24 + (i % 9 === 0 ? 12 : 0)),
      baseRot: (rng() - 0.5) * 26,
      spawnTime: 0.28 + tNorm * 1.95,
      freqX: 31 + rng() * 34,
      freqY: 35 + rng() * 36,
      phase: rng() * Math.PI * 2,
      amp: 5 + rng() * 11,
      color: colors[i % colors.length],
      label: variants[i % variants.length],
    });
  }

  return stamps;
}

function drawStalkerFaceCanvas(canvas: HTMLCanvasElement, elapsed: number) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = canvas.width;
  const H = canvas.height;
  ctx.imageSmoothingEnabled = false;

  ctx.fillStyle = '#050406';
  ctx.fillRect(0, 0, W, H);

  // Subtle pixel static grain in dark periphery
  const frameTick = Math.floor(elapsed * 24);
  for (let y = 0; y < H; y += 2) {
    for (let x = 0; x < W; x += 2) {
      const h = ((x * 73856093) ^ (y * 19349663) ^ (frameTick * 83492791)) >>> 0;
      if ((h & 31) === 0) {
        ctx.fillStyle = (h & 64) ? '#140c10' : '#0f0e13';
        ctx.fillRect(x, y, 2, 2);
      }
    }
  }

  // Gaunt, distorted pale skull silhouette
  const jx = Math.round(Math.sin(elapsed * 49) * 1.6);
  const jy = Math.round(Math.cos(elapsed * 58) * 1.4);
  const cx = Math.floor(W / 2) + jx;
  const cy = Math.floor(H / 2) + jy;

  // Tattered dark shroud framing face
  ctx.fillStyle = '#0e0c10';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 4, 41, 49, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pale ashen skin cranium & sunken jaw
  ctx.fillStyle = '#a59e98';
  ctx.beginPath();
  ctx.ellipse(cx, cy - 6, 31, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx, cy + 19, 21, 25, 0, 0, Math.PI * 2);
  ctx.fill();

  // PS1 stepped contour shading & hollow cheek shadows
  ctx.fillStyle = '#8b837d';
  ctx.fillRect(cx - 28, cy - 10, 8, 30);
  ctx.fillRect(cx + 20, cy - 10, 8, 30);
  ctx.fillStyle = '#736c67';
  ctx.fillRect(cx - 22, cy + 6, 8, 22);
  ctx.fillRect(cx + 14, cy + 6, 8, 22);
  ctx.fillStyle = '#bdb5ae';
  ctx.fillRect(cx - 14, cy - 30, 28, 12);
  ctx.fillRect(cx - 5, cy - 4, 10, 14);

  // Deep gaunt eye sockets
  ctx.fillStyle = '#141013';
  ctx.fillRect(cx - 24, cy - 18, 18, 16);
  ctx.fillRect(cx + 6, cy - 18, 18, 16);
  ctx.fillStyle = '#070508';
  ctx.fillRect(cx - 22, cy - 16, 14, 12);
  ctx.fillRect(cx + 8, cy - 16, 14, 12);

  // Staring wide whites + bloodshot corners + dead-center trembling pupils fixed on player
  const pupilJitX = Math.round(Math.sin(elapsed * 67) * 0.8);
  const pupilJitY = Math.round(Math.cos(elapsed * 73) * 0.8);
  for (const side of [-1, 1]) {
    const ex = side < 0 ? cx - 21 : cx + 9;
    const ey = cy - 15;
    // Sclera
    ctx.fillStyle = '#ece6de';
    ctx.fillRect(ex, ey, 12, 10);
    // Faint bloodshot corners
    ctx.fillStyle = '#8f1b24';
    ctx.fillRect(ex, ey + 4, 2, 2);
    ctx.fillRect(ex + 10, ey + 4, 2, 2);
    // Crimson outer iris halo
    ctx.fillStyle = '#7d1018';
    ctx.fillRect(ex + 3 + pupilJitX, ey + 2 + pupilJitY, 6, 6);
    // Void black dilated pupil locked on player
    ctx.fillStyle = '#040204';
    ctx.fillRect(ex + 4 + pupilJitX, ey + 3 + pupilJitY, 4, 4);
    // Unblinking wet glint
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ex + 4 + pupilJitX, ey + 3 + pupilJitY, 1, 1);

    // Dark tear trails pouring straight down gaunt cheeks
    ctx.fillStyle = '#18141c';
    ctx.fillRect(ex + 4, ey + 11, 3, 28);
    ctx.fillStyle = '#2c2530';
    ctx.fillRect(ex + 5, ey + 13, 1, 24);
  }

  // Hollow pinched nose cavities
  ctx.fillStyle = '#1c171b';
  ctx.fillRect(cx - 3, cy + 3, 2, 5);
  ctx.fillRect(cx + 1, cy + 3, 2, 5);

  // Trembling, agonizing gaping mouth crying out
  const mouthOpen = 15 + Math.round(Math.abs(Math.sin(elapsed * 22)) * 5);
  ctx.fillStyle = '#2a161a';
  ctx.fillRect(cx - 13, cy + 14, 26, mouthOpen + 4);
  ctx.fillStyle = '#070406';
  ctx.fillRect(cx - 10, cy + 16, 20, mouthOpen);

  // Uneven crooked pixel teeth along upper & lower jaw
  ctx.fillStyle = '#cdc5bc';
  ctx.fillRect(cx - 9, cy + 16, 3, 3);
  ctx.fillRect(cx - 3, cy + 16, 3, 4);
  ctx.fillRect(cx + 3, cy + 16, 3, 3);
  ctx.fillRect(cx + 7, cy + 16, 3, 3);
  ctx.fillRect(cx - 7, cy + 16 + mouthOpen - 3, 3, 3);
  ctx.fillRect(cx + 1, cy + 16 + mouthOpen - 3, 3, 3);
}

export function StalkerJumpscareOverlay({
  jumpscare,
  language = 'pt-BR',
}: StalkerJumpscareOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const stamps = useMemo(() => {
    if (!jumpscare?.active) return [];
    return buildTextFlood(jumpscare.seed, language);
  }, [jumpscare?.active, jumpscare?.seed, language]);

  const elapsed = jumpscare?.elapsed ?? 0;

  useEffect(() => {
    if (!jumpscare?.active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawStalkerFaceCanvas(canvas, elapsed);
  }, [jumpscare?.active, elapsed]);

  if (!jumpscare || !jumpscare.active) {
    return null;
  }

  const visibleStamps = stamps.filter((s) => elapsed >= s.spawnTime);

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-black/95 select-none"
      role="alert"
      aria-live="assertive"
    >
      {/* Centered gaunt staring face canvas */}
      <canvas
        ref={canvasRef}
        width={112}
        height={112}
        className="ps1-jumpscare-face-shake image-pixelated relative z-10 h-[min(78vh,90vw)] w-[min(78vh,90vw)] border-4 border-[#300a0e] bg-[#050406] shadow-[0_0_90px_rgba(180,10,20,0.45)]"
      />

      {/* Full-viewport trembling flood of red "fica comigo :(" variations */}
      <svg
        className="pointer-events-none fixed inset-0 z-20 h-full w-full"
        viewBox="0 0 1000 600"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {visibleStamps.map((s) => {
          const age = elapsed - s.spawnTime;
          const tremorBoost = Math.min(1.65, 1 + age * 0.35);
          const dx = Math.sin(elapsed * s.freqX + s.phase) * s.amp * tremorBoost;
          const dy = Math.cos(elapsed * s.freqY + s.phase * 1.37) * s.amp * tremorBoost;
          const rot = s.baseRot + Math.sin(elapsed * (s.freqX * 0.45) + s.phase) * 4.5;
          const tx = (s.baseX + dx).toFixed(1);
          const ty = (s.baseY + dy).toFixed(1);
          return (
            <text
              key={s.id}
              x={0}
              y={0}
              transform={`translate(${tx}, ${ty}) rotate(${rot.toFixed(2)})`}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize={s.fontSize}
              fill={s.color}
              stroke="#120204"
              strokeWidth={4.5}
              paintOrder="stroke"
              className="font-pixel tracking-wider"
            >
              {s.label}
            </text>
          );
        })}
      </svg>
    </div>
  );
}
