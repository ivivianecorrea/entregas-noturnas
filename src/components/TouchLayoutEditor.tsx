import React, { useRef, useState } from 'react';
import type { GameLanguage } from '../game/i18n';
import {
  clampMobilePlacement,
  getMobileControlLabel,
  MOBILE_CONTROL_BASE_PX,
  MOBILE_CONTROL_ORDER,
  MOBILE_OPACITY_MAX,
  MOBILE_OPACITY_MIN,
  MOBILE_SCALE_MAX,
  MOBILE_SCALE_MIN,
  type MobileControlId,
  type MobileLayoutMap,
} from '../game/mobileLayout';

interface TouchLayoutEditorProps {
  open: boolean;
  language: GameLanguage;
  layout: MobileLayoutMap;
  onChangeLayout: (next: MobileLayoutMap) => void;
  onResetLayout: () => void;
  onClose: () => void;
}

export const TouchLayoutEditor: React.FC<TouchLayoutEditorProps> = ({
  open,
  language,
  layout,
  onChangeLayout,
  onResetLayout,
  onClose,
}) => {
  const en = language === 'en';
  const [selectedId, setSelectedId] = useState<MobileControlId>('joystick');
  const dragRef = useRef<{
    id: MobileControlId;
    pointerId: number;
  } | null>(null);

  if (!open) return null;

  const selected = layout[selectedId];

  const updateControl = (
    id: MobileControlId,
    patch: Partial<MobileLayoutMap[MobileControlId]>
  ) => {
    const nextPlacement = clampMobilePlacement({ ...layout[id], ...patch }, layout[id]);
    onChangeLayout({
      ...layout,
      [id]: nextPlacement,
    });
  };

  return (
    <div
      data-touch-control="true"
      className="fixed inset-0 z-50 touch-none select-none bg-black/68"
      role="dialog"
      aria-modal="true"
      aria-label={en ? 'Edit mobile controls layout' : 'Editar layout dos controles'}
    >
      {/* Top Toolbar */}
      <div
        data-touch-control="true"
        className="ps1-title-panel font-pixel fixed left-1/2 z-50 flex w-[min(96vw,560px)] -translate-x-1/2 flex-col gap-2.5 p-3 sm:p-4"
        style={{ top: 'calc(env(safe-area-inset-top, 0px) + 10px)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#ffe885] sm:text-base">
              {en ? 'Edit Touch Layout' : 'Editar layout dos controles'}
            </h2>
            <p className="text-[11px] text-white/85 sm:text-xs">
              {en
                ? 'Drag any control to move it. Changes save automatically.'
                : 'Arraste cada botão ou analógico para reposicionar. Salva automaticamente.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onResetLayout}
              className="ps1-title-btn cursor-pointer px-2.5 py-1.5 text-xs font-bold text-white"
            >
              {en ? 'Reset default' : 'Restaurar padrão'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="ps1-title-btn-selected cursor-pointer px-3 py-1.5 text-xs font-bold text-white"
            >
              {en ? 'Done' : 'Concluir'}
            </button>
          </div>
        </div>

        {/* Selected Control Sliders */}
        <div className="ps1-title-divider flex flex-col gap-2 border-t pt-2 sm:flex-row sm:items-center sm:gap-4">
          <div className="min-w-[120px] text-xs font-bold text-[#ffd966]">
            &gt; {getMobileControlLabel(selectedId, language)}
          </div>
          <label className="flex flex-1 items-center gap-2 text-xs text-white">
            <span className="w-16 shrink-0">{en ? 'Size' : 'Tamanho'}</span>
            <input
              type="range"
              min={MOBILE_SCALE_MIN}
              max={MOBILE_SCALE_MAX}
              step={0.05}
              value={selected.scale}
              onChange={(e) =>
                updateControl(selectedId, { scale: Number(e.target.value) })
              }
              className="flex-1 cursor-pointer accent-[#ffd966]"
            />
            <span className="w-10 text-right">{Math.round(selected.scale * 100)}%</span>
          </label>
          <label className="flex flex-1 items-center gap-2 text-xs text-white">
            <span className="w-16 shrink-0">{en ? 'Opacity' : 'Opacidade'}</span>
            <input
              type="range"
              min={MOBILE_OPACITY_MIN}
              max={MOBILE_OPACITY_MAX}
              step={0.05}
              value={selected.opacity}
              onChange={(e) =>
                updateControl(selectedId, { opacity: Number(e.target.value) })
              }
              className="flex-1 cursor-pointer accent-[#ffd966]"
            />
            <span className="w-10 text-right">{Math.round(selected.opacity * 100)}%</span>
          </label>
        </div>
      </div>

      {/* Draggable Controls Preview Canvas */}
      {MOBILE_CONTROL_ORDER.map((id) => {
        const p = layout[id];
        const base = MOBILE_CONTROL_BASE_PX[id];
        const isSelected = selectedId === id;
        const isRound = id === 'joystick' || id === 'interact' || id === 'jump';

        return (
          <div
            key={id}
            data-touch-control="true"
            role="button"
            tabIndex={0}
            aria-label={getMobileControlLabel(id, language)}
            style={{
              left: `${p.xPct}vw`,
              top: `${p.yPct}vh`,
              width: base.w,
              height: base.h,
              opacity: p.opacity,
              transform: `translate(-50%, -50%) scale(${p.scale})`,
              transformOrigin: 'center center',
            }}
            onPointerDown={(e) => {
              e.stopPropagation();
              e.preventDefault();
              setSelectedId(id);
              dragRef.current = { id, pointerId: e.pointerId };
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // ignore
              }
            }}
            onPointerMove={(e) => {
              const drag = dragRef.current;
              if (!drag || drag.id !== id || drag.pointerId !== e.pointerId) return;
              e.stopPropagation();
              e.preventDefault();
              const vw = Math.max(1, window.innerWidth);
              const vh = Math.max(1, window.innerHeight);
              const nextXPct = (e.clientX / vw) * 100;
              const nextYPct = (e.clientY / vh) * 100;
              updateControl(id, { xPct: nextXPct, yPct: nextYPct });
            }}
            onPointerUp={(e) => {
              if (dragRef.current?.pointerId === e.pointerId) {
                dragRef.current = null;
              }
            }}
            onPointerCancel={(e) => {
              if (dragRef.current?.pointerId === e.pointerId) {
                dragRef.current = null;
              }
            }}
            className={`font-pixel fixed flex cursor-grab touch-none items-center justify-center border-2 px-1 text-center text-[11px] font-bold uppercase text-white shadow-[2px_2px_0px_#000000] active:cursor-grabbing ${
              isRound ? 'rounded-full' : ''
            } ${
              isSelected
                ? 'border-[#ffe885] bg-[#6e4b08]/85 text-[#fff4a8]'
                : 'border-white/90 bg-black/60'
            }`}
          >
            {getMobileControlLabel(id, language)}
          </div>
        );
      })}
    </div>
  );
};
